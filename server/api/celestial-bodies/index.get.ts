import { and, asc, count, desc, eq, inArray, like, sql } from 'drizzle-orm'

import { CATALOG_SORT_COLUMNS, SORT_ORDERS, type CatalogSortColumn, type SortOrder } from '~~/shared/constants/catalog'
import { CELESTIAL_BODY_TYPES } from '~~/shared/constants/db'
import { PAGINATION_QUERY_SCHEMA } from '~~/server/utils/schemas'
import type { CelestialBodyDetail, PaginatedApiResult } from '~~/shared/types/api'
import type { PlanetRing } from '~~/shared/types/db'
import { mapCatalogRowToDetail, type CatalogRow } from '~~/server/mappers/api/catalog-object-to-api'
import { SQL_ORDER_BODY_TYPE } from '~~/server/utils/sql'
import { SOLAR_MASS_KG, SOLAR_RADIUS_KM } from '~~/shared/utils/astronomy'
import { catalogObjects, planetRings, solarSystemBodies, stars } from '~~/server/db/schema'
import { transformIntoArray } from '~~/server/utils/transform'
import z from 'zod'

const querySchema = PAGINATION_QUERY_SCHEMA.extend({
  types: z.preprocess(
    val => transformIntoArray(val),
    z.array(z.enum(CELESTIAL_BODY_TYPES)).optional()
  ),
  search: z.coerce.string().toLowerCase().optional(),
  sortBy: z.enum(CATALOG_SORT_COLUMNS).optional(),
  sortOrder: z.enum(SORT_ORDERS).default('asc')
})

const SORT_COLUMNS = {
  name: catalogObjects.name,
  type: catalogObjects.type,
  radius: sql<number>`COALESCE(${solarSystemBodies.meanRadiusKm}, ${stars.radiusSolar} * ${SOLAR_RADIUS_KM})`,
  volume: solarSystemBodies.volumeKm3,
  mass: sql<number>`COALESCE(${solarSystemBodies.massKg}, ${stars.massSolar} * ${SOLAR_MASS_KG})`
} satisfies Record<CatalogSortColumn, unknown>

const NUMERIC_SORT_COLUMNS = new Set<CatalogSortColumn>(['radius', 'volume', 'mass'])

function getOrderBy(sortBy?: CatalogSortColumn, sortOrder: SortOrder = 'asc') {
  if (!sortBy) {
    return [
      SQL_ORDER_BODY_TYPE,
      asc(solarSystemBodies.semimajorAxisKm),
      asc(catalogObjects.name)
    ]
  }

  const expression = SORT_COLUMNS[sortBy]
  const direction = sortOrder === 'desc' ? desc : asc
  const orderBy = []

  if (NUMERIC_SORT_COLUMNS.has(sortBy)) {
    orderBy.push(asc(sql`${expression} IS NULL`))
  }

  orderBy.push(direction(expression))

  if (sortBy !== 'name') {
    orderBy.push(asc(catalogObjects.name))
  }

  orderBy.push(asc(catalogObjects.id))

  return orderBy
}

export default defineEventHandler(async (event): Promise<PaginatedApiResult<CelestialBodyDetail>> => {
  const { types, search, page, pageSize, sortBy, sortOrder } = await getValidatedQuery(event, querySchema.parse)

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
      .orderBy(...getOrderBy(sortBy, sortOrder))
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
    data: rows.map(row => mapCatalogRowToDetail(row, ringsByBodyId.get(row.object.id))),
    total
  }
})
