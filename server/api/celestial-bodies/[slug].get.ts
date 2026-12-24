import { catalogObjects, planetRings, solarSystemBodies, stars } from 'hub:db:schema'

import type { CelestialBodyDetail } from '~~/shared/types/api'
import { db } from 'hub:db'
import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event): Promise<CelestialBodyDetail> => {
  const slug = getRouterParam(event, 'slug')
  const [row] = await db
    .select({
      object: catalogObjects,
      body: solarSystemBodies,
      star: stars
    })
    .from(catalogObjects)
    .leftJoin(solarSystemBodies, eq(solarSystemBodies.objectId, catalogObjects.id))
    .leftJoin(stars, eq(stars.objectId, catalogObjects.id))
    .where(eq(catalogObjects.slug, slug!))
    .limit(1)

  /**
   * `row` always exists thanks to the middleware `validation`.
   */
  const { object, body, star } = row!

  if (body) {
    const rings = await db
      .select()
      .from(planetRings)
      .where(eq(planetRings.bodyId, body.objectId))

    const detail = { ...object, ...body }
    return rings.length > 0 ? { ...detail, rings } : detail
  }

  return { ...object, star: star! }
})
