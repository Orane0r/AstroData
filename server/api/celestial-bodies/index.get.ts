import type { H3Event } from 'h3'
import type { SQL } from 'drizzle-orm'
import { and, asc, count, desc, eq, inArray, like, sql } from 'drizzle-orm'

import { CATALOG_SORT_COLUMNS, type CatalogSortColumn } from '~~/shared/constants/catalog'
import { CELESTIAL_BODY_TYPES } from '~~/shared/constants/db'
import { DEFAULT_I18N_LOCALE, I18N_LOCALE_CODES } from '~~/shared/constants/locales'
import type { SortOrder } from '~~/shared/constants/sorting'
import { PAGINATION_QUERY_SCHEMA, createSortingQuerySchema } from '~~/server/utils/schemas'
import type { CelestialBodyDetail, PaginatedApiResult } from '~~/shared/types/api'
import type { PlanetRing } from '~~/shared/types/db'
import { mapCatalogRowToDetail, type CatalogRow } from '~~/server/mappers/api/catalog-object-to-api'
import { localizedBodyTypeRanks } from '~~/server/utils/body-type-sort'
import { detectLocale } from '~~/i18n/localeDetector'
import { SQL_ORDER_BODY_TYPE, sqlBodyTypeOrder } from '~~/server/utils/sql'
import { catalogObjects, planetRings, solarSystemBodies, stars } from '~~/server/db/schema'
import { transformIntoArray } from '~~/server/utils/transform'
import z from 'zod'

const querySchema = z.object({
  ...PAGINATION_QUERY_SCHEMA.shape,
  ...createSortingQuerySchema(CATALOG_SORT_COLUMNS).shape,
  types: z.preprocess(
    val => transformIntoArray(val),
    z.array(z.enum(CELESTIAL_BODY_TYPES)).optional()
  ),
  search: z.coerce.string().toLowerCase().optional(),
  locale: z.enum(I18N_LOCALE_CODES).optional()
})

/**
 * The Sun row seeded in both `solar_system_bodies` and `stars`. Its radius in
 * km converts star solar units so both families sort on the same scale
 * without hardcoded constants.
 */
const sunValues = db
  .select({
    radiusKm: solarSystemBodies.meanRadiusKm
  })
  .from(solarSystemBodies)
  .innerJoin(catalogObjects, eq(catalogObjects.id, solarSystemBodies.objectId))
  .where(eq(catalogObjects.slug, 'sun'))
  .as('sun')

/**
 * Converts sort values into SQL expressions because the same value can target different columns depending on the body family.
 *
 * Example: radius is stored as `meanRadiusKm` in solarSystemBodies and
 * `radiusSolar` for stars. We have to convert the radius of stars into km to
 * sort them together with solar system bodies.
 * Temperature uses the solar system average, or the star surface temperature
 * for stars. Stars have no semimajor axis, so distance sorting puts them last.
 */
const SORT_COLUMNS = {
  name: catalogObjects.name,
  radius: sql<number>`COALESCE(${solarSystemBodies.meanRadiusKm}, ${stars.radiusSolar} * ${sunValues.radiusKm})`,
  distance: solarSystemBodies.semimajorAxisKm,
  temperature: sql<number>`COALESCE(${solarSystemBodies.averageTemperatureK}, ${stars.temperatureK})`
} satisfies Record<Exclude<CatalogSortColumn, 'type'>, unknown>

const NUMERIC_SORT_COLUMNS = new Set<CatalogSortColumn>(['radius', 'distance', 'temperature'])

/**
 * Builds the `ORDER BY` expressions for the paginated catalog list.
 *
 * Without `sortBy`, keeps the legacy default order: body type, semimajor axis, then name. With an explicit sort, null values in numeric columns stay last in both directions, and ties are broken by name (unless sorting by name) then id so pagination stays deterministic.
 *
 * @param event Request event, used to resolve the locale for `type` sorting.
 * @param sortBy Column to sort by, or undefined for the default order.
 * @param sortOrder Sort direction, defaults to ascending.
 * @returns Expressions to spread into the query's `.orderBy(...)`.
 */
async function getOrderBy(event: H3Event, sortBy: CatalogSortColumn | undefined, sortOrder: SortOrder = 'asc') {
  if (!sortBy) {
    return [
      SQL_ORDER_BODY_TYPE,
      asc(solarSystemBodies.semimajorAxisKm),
      asc(catalogObjects.name)
    ]
  }

  const expression = sortBy === 'type'
    ? sqlBodyTypeOrder(localizedBodyTypeRanks(
        await useTranslation(event),
        detectLocale(event, DEFAULT_I18N_LOCALE)
      ))
    : SORT_COLUMNS[sortBy]
  const direction = sortOrder === 'desc' ? desc : asc
  const orderBy: SQL[] = []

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
      .crossJoin(sunValues)
      .where(whereClause)
      .orderBy(...(await getOrderBy(event, sortBy, sortOrder)))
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
