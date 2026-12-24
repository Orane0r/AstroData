import { and, asc, count, eq, inArray, like } from 'drizzle-orm'

import { CELESTIAL_BODY_TYPES } from '~~/shared/constants/db'
import { PAGINATION_QUERY_SCHEMA } from '~~/server/utils/schemas'
import type { CelestialBodyCatalog, PaginatedApiResult } from '~~/shared/types/api'
import type { PlanetRing } from '~~/shared/types/db'
import { mapCatalogRowToCatalog, type CatalogRow } from '~~/server/mappers/api/catalog-object-to-api'
import { SQL_ORDER_BODY_TYPE } from '~~/server/utils/sql'
import { catalogObjects, planetRings, solarSystemBodies, stars } from '~~/server/db/schema'
import { transformIntoArray } from '~~/server/utils/transform'
import z from 'zod'

const querySchema = PAGINATION_QUERY_SCHEMA.extend({
  types: z.preprocess(
    val => transformIntoArray(val),
    z.array(z.enum(CELESTIAL_BODY_TYPES)).optional()
  ),
  search: z.coerce.string().toLowerCase().optional()
})

export default defineEventHandler(async (event): Promise<PaginatedApiResult<CelestialBodyCatalog>> => {
  const { types, search, page, pageSize } = await getValidatedQuery(event, querySchema.parse)

  const whereClause = and(
    types ? inArray(catalogObjects.type, types) : undefined,
    search ? like(catalogObjects.name, `%${search}%`) : undefined
  )

  const [rowData, totalResult] = await Promise.all([
    db
      .select({
        object: catalogObjects,
        solar: solarSystemBodies,
        star: stars
      })
      .from(catalogObjects)
      .leftJoin(solarSystemBodies, eq(solarSystemBodies.objectId, catalogObjects.id))
      .leftJoin(stars, eq(stars.objectId, catalogObjects.id))
      .where(whereClause)
      .orderBy(
        SQL_ORDER_BODY_TYPE,
        asc(solarSystemBodies.semimajorAxisKm),
        asc(catalogObjects.name)
      )
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ total: count() }).from(catalogObjects).where(whereClause)
  ])

  const rows = rowData as CatalogRow[]
  const bodyIds = rows.map(row => row.object.id)
  const ringRows = bodyIds.length > 0
    ? await db.select().from(planetRings).where(inArray(planetRings.bodyId, bodyIds))
    : []
  const ringsByBodyId = new Map<number, PlanetRing[]>()

  for (const ring of ringRows) {
    const rings = ringsByBodyId.get(ring.bodyId) ?? []
    rings.push(ring)
    ringsByBodyId.set(ring.bodyId, rings)
  }

  const total = totalResult[0]?.total ?? 0

  return {
    data: rows.map(row => mapCatalogRowToCatalog(row, ringsByBodyId.get(row.object.id))),
    total
  }
})
