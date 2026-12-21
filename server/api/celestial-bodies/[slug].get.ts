import { celestialBodies, planetRings } from 'hub:db:schema'
import { db } from 'hub:db'
import { eq } from 'drizzle-orm'

import type { CelestialBodyWithRelations } from '~~/shared/types/api'

export default defineEventHandler(async (event): Promise<CelestialBodyWithRelations> => {
  const slug = getRouterParam(event, 'slug')
  const [body] = await db
    .select()
    .from(celestialBodies)
    .where(eq(celestialBodies.slug, slug!))
    .limit(1)

  if (!body) {
    throw createError({
      status: 404,
      statusText: `Celestial body with slug ${slug} not found.`
    })
  }

  const rings = await db
    .select()
    .from(planetRings)
    .where(eq(planetRings.bodyId, body.id))

  return rings.length > 0 ? { ...body, rings } : body
})
