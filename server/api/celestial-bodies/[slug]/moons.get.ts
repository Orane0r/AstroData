import { and, eq } from 'drizzle-orm'

import { catalogObjects, solarSystemBodies } from 'hub:db:schema'
import { db } from 'hub:db'
import type { CelestialBody } from '~~/shared/types/db'

export default defineEventHandler(async (event): Promise<CelestialBody[]> => {
  const slug = getRouterParam(event, 'slug')
  const [parent] = await db
    .select({ id: catalogObjects.id })
    .from(catalogObjects)
    .innerJoin(solarSystemBodies, eq(solarSystemBodies.objectId, catalogObjects.id))
    .where(eq(catalogObjects.slug, slug!))
    .limit(1)

  if (!parent) {
    return []
  }

  const rows = await db
    .select({
      object: catalogObjects,
      body: solarSystemBodies
    })
    .from(catalogObjects)
    .innerJoin(solarSystemBodies, eq(solarSystemBodies.objectId, catalogObjects.id))
    .where(and(
      eq(catalogObjects.parentId, parent.id),
      eq(catalogObjects.type, 'Moon')
    ))

  return rows.map(row => ({ ...row.object, ...row.body }))
})
