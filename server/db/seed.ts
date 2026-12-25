import type { SolarSystem } from '../types/solar-system'
import type { PlanetRingData } from '../types/planet-ring'
import type { NewCatalogObject, NewStar } from '~~/shared/types/db'
import { buildSlugMap, mapSolarSystemBodiesApiToDb } from '../mappers/db/solar-system-to-db'
import { mapPlanetRingDataToDb } from '../mappers/db/planet-ring-to-db'
import { countStarsCsvRows, mapStarsCsvToDb, type MappedStar } from '../mappers/db/star-to-db'
import { count, eq, sql } from 'drizzle-orm'
import { db, schema } from '@nuxthub/db'
import { useStorage } from 'nitropack/runtime'

import type { WikipediaLinks } from '../types/wikipedia-link'
import { buildWikipediaUrl } from '../services/wikipedia'
import { consola } from 'consola'
import solarSystemData from '../data/solar_system.json'
import wikipediaData from '../data/wikipedia.json'
import planetRingsData from '../data/planet_rings.json'

/**
 * Bump this value when `server/data/*.json` changes without a migration,
 * to force a re-seed on the next startup.
 */
export const SEED_DATA_VERSION = 8

const RINGS_BY_SLUG = planetRingsData as Record<string, PlanetRingData[]>
const STAR_INSERT_BATCH_SIZE = 500

async function loadStarsCsv(): Promise<string> {
  const raw = await useStorage('assets:catalogs').getItemRaw<string | ArrayBuffer | Uint8Array>('stars.csv')

  if (raw == null) {
    throw new Error('stars.csv not found in server assets')
  }

  if (typeof raw === 'string') {
    return raw
  }

  return new TextDecoder().decode(raw instanceof ArrayBuffer ? new Uint8Array(raw) : raw)
}

type SeedOptions = {
  onProgress?: (done: number, total: number) => void
}

/**
 * Seeds the database from the JSON datasets.
 * Also stores the migration and seed versions it ran with, so the next
 * migration can trigger a re-seed.
 */
export async function seedDatabase({ onProgress }: SeedOptions = {}) {
  consola.start('Seeding database...')

  const solarSystem = solarSystemData as SolarSystem
  /**
   * `wikipedia.json` maps each catalog slug to its English Wikipedia article
   * path (without the base URL); rebuild the full URL once here.
   */
  const wikiPaths = wikipediaData as WikipediaLinks
  const wikiUrlBySlug = new Map(
    Object.entries(wikiPaths).map(([slug, path]) => [slug, buildWikipediaUrl(path)])
  )
  /**
   * The Sun is seeded as a solar system body from `solar_system.json` and as
   * HYG star 0 in `stars`, both linked to the same `catalog_objects` row.
   */
  const solarBodies = solarSystem.bodies
  const slugByApiId = buildSlugMap(solarBodies)
  const bodiesWithoutParent = solarBodies.filter(body => body.aroundPlanet == null)
  const bodiesWithParent = solarBodies.filter(body => body.aroundPlanet != null)
  const starsCsv = await loadStarsCsv()
  const lastMigration = await getLatestAppliedMigration()
  const total = solarBodies.length + countStarsCsvRows(starsCsv)
  let done = 0

  const advance = (count = 1) => {
    done += count
    onProgress?.(done, total)
  }

  const cachedIds: { idDb: number, idApi: string }[] = []

  await db.transaction(async (tx) => {
    await tx.delete(schema.stars)
    await tx.delete(schema.planetRings)
    await tx.delete(schema.solarSystemBodies)
    await tx.delete(schema.catalogObjects)

    for (const body of bodiesWithoutParent) {
      const slug = slugByApiId.get(body.id)!
      const mapped = await mapSolarSystemBodiesApiToDb(body, null, wikiUrlBySlug.get(slug) ?? null, slug)
      const result = await tx.insert(schema.catalogObjects).values(mapped.object)
      const objectId = Number(result.lastInsertRowid)

      await tx.insert(schema.solarSystemBodies).values({ ...mapped.body, objectId })
      cachedIds.push({ idDb: objectId, idApi: body.id })
      advance()
    }

    await Array.fromAsync(bodiesWithParent, async (body) => {
      const parentId = cachedIds.find(cachedId => body.aroundPlanet?.planet
        == cachedId.idApi)?.idDb ?? null
      const slug = slugByApiId.get(body.id)!
      const mapped = await mapSolarSystemBodiesApiToDb(body, parentId, wikiUrlBySlug.get(slug) ?? null, slug)

      const result = await tx.insert(schema.catalogObjects).values(mapped.object)
      const objectId = Number(result.lastInsertRowid)

      await tx.insert(schema.solarSystemBodies).values({ ...mapped.body, objectId })
      cachedIds.push({ idDb: objectId, idApi: body.id })
      advance()
    })

    const insertedBodies = await tx
      .select({ id: schema.catalogObjects.id, slug: schema.catalogObjects.slug })
      .from(schema.solarSystemBodies)
      .innerJoin(schema.catalogObjects, eq(schema.solarSystemBodies.objectId, schema.catalogObjects.id))

    const solarObjectIdBySlug = new Map(
      insertedBodies.map(({ id, slug }) => [slug, id])
    )

    const rings = insertedBodies.flatMap(({ id, slug }) =>
      (RINGS_BY_SLUG[slug] ?? []).map(ring => mapPlanetRingDataToDb(ring, id))
    )

    if (rings.length > 0) {
      await tx.insert(schema.planetRings).values(rings)
    }

    const usedSlugs = new Set(slugByApiId.values())
    let nextObjectId = cachedIds.reduce((max, entry) => Math.max(max, entry.idDb), 0) + 1
    let starBatch: MappedStar[] = []

    const flushStarBatch = async () => {
      if (starBatch.length === 0) {
        return
      }

      const objects: NewCatalogObject[] = []
      const details: NewStar[] = []

      for (const { object, star } of starBatch) {
        const objectId = nextObjectId++
        objects.push({ ...object, id: objectId, wikipedia: wikiUrlBySlug.get(object.slug) ?? null })
        details.push({ ...star, objectId })
      }

      await tx.insert(schema.catalogObjects).values(objects)
      await tx.insert(schema.stars).values(details)
      advance(starBatch.length)
      starBatch = []
    }

    for await (const star of mapStarsCsvToDb(starsCsv, usedSlugs)) {
      // HYG id 0 is the Sun, already inserted as a solar system body.
      if (star.star.hygId === 0) {
        const objectId = solarObjectIdBySlug.get(star.object.slug)
        if (objectId == null) {
          throw new Error(`Solar system star "${star.object.slug}" must exist in solar_system_bodies`)
        }

        await tx.insert(schema.stars).values({ ...star.star, objectId })
        advance()
        continue
      }

      starBatch.push(star)

      if (starBatch.length >= STAR_INSERT_BATCH_SIZE) {
        await flushStarBatch()
      }
    }

    await flushStarBatch()

    await tx
      .insert(schema.seedState)
      .values({
        id: 1,
        lastMigration: lastMigration ?? 'none',
        seedVersion: SEED_DATA_VERSION,
        seededAt: Date.now()
      })
      .onConflictDoUpdate({
        target: schema.seedState.id,
        set: {
          lastMigration: lastMigration ?? 'none',
          seedVersion: SEED_DATA_VERSION,
          seededAt: Date.now()
        }
      })
  })

  onProgress?.(total, total)
  consola.success('Database seeded successfully.')
}

/**
 * Whether the database must be seeded again: empty table, no seed marker yet,
 * new migration applied, or seed data version bumped.
 */
export async function needsSeed(): Promise<boolean> {
  const [bodyCount] = await db
    .select({ total: count() })
    .from(schema.solarSystemBodies)

  if ((bodyCount?.total ?? 0) === 0) {
    return true
  }

  const [marker] = await db
    .select()
    .from(schema.seedState)
    .where(eq(schema.seedState.id, 1))
    .limit(1)

  if (!marker) {
    return true
  }

  const lastMigration = await getLatestAppliedMigration()

  return marker.lastMigration !== (lastMigration ?? 'none')
    || marker.seedVersion !== SEED_DATA_VERSION
}

/**
 * Latest migration applied by NuxtHub (`_hub_migrations` is managed by the module).
 */
export async function getLatestAppliedMigration(): Promise<string | null> {
  const row = await db.get<{ name: string }>(
    sql`select name from _hub_migrations order by id desc limit 1`
  )

  return row?.name ?? null
}
