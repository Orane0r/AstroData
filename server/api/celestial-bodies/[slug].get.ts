import { catalogObjects, planetRings, solarSystemBodies } from 'hub:db:schema'
import { db } from 'hub:db'
import { eq } from 'drizzle-orm'

import type { CelestialBodyWithRelations } from '~~/shared/types/api'

export default defineEventHandler(async (event): Promise<CelestialBodyWithRelations> => {
  const slug = getRouterParam(event, 'slug')
  const [row] = await db
    .select({
      object: catalogObjects,
      body: solarSystemBodies
    })
    .from(solarSystemBodies)
    .innerJoin(catalogObjects, eq(solarSystemBodies.objectId, catalogObjects.id))
    .where(eq(catalogObjects.slug, slug!))
    .limit(1)

  if (!row) {
    throw createError({
      status: 404,
      statusText: `Celestial body with slug ${slug} not found.`
    })
  }

  const rings = await db
    .select()
    .from(planetRings)
    .where(eq(planetRings.bodyId, row.body.objectId))

  const body = { ...row.object, ...row.body }
  return rings.length > 0 ? { ...body, rings } : body
})
