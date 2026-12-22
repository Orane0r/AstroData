import type { CelestialBodyType } from '~~/shared/types/db'
import { SQL_ORDER_BODY_TYPE } from '~~/server/utils/sql'
import { catalogObjects, solarSystemBodies } from '~~/server/db/schema'
import { db } from 'hub:db'
import { eq } from 'drizzle-orm'

export default defineEventHandler<Promise<CelestialBodyType[]>>(async () => {
  const types = await db
    .selectDistinct({ type: catalogObjects.type })
    .from(solarSystemBodies)
    .innerJoin(catalogObjects, eq(solarSystemBodies.objectId, catalogObjects.id))
    .orderBy(SQL_ORDER_BODY_TYPE)

  return types.map(t => t.type)
})
