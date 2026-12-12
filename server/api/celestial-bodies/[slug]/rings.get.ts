import { celestialBodies, planetRings } from 'hub:db:schema'

import { db } from 'hub:db'
import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event): Promise<PlanetRing[]> => {
  const slug = getRouterParam(event, 'slug')
  const [body] = await db
    .select({ id: celestialBodies.id })
    .from(celestialBodies)
    .where(eq(celestialBodies.slug, slug!))
    .limit(1)

  return db
    .select()
    .from(planetRings)
    .where(eq(planetRings.bodyId, body!.id))
})
