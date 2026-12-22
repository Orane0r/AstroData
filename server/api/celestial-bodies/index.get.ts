import { and, asc, count, eq, getTableColumns, inArray, like } from 'drizzle-orm'

import { CELESTIAL_BODY_TYPES } from '~~/shared/constants/db'
import { PAGINATION_QUERY_SCHEMA } from '~~/server/utils/schemas'
import type { CelestialBodyWithRelations, PaginatedApiResult } from '~~/shared/types/api'
import type { CelestialBody, PlanetRing } from '~~/shared/types/db'
import { SQL_ORDER_BODY_TYPE } from '~~/server/utils/sql'
import { catalogObjects, planetRings, solarSystemBodies } from '~~/server/db/schema'
import { transformIntoArray } from '~~/server/utils/transform'
import z from 'zod'

const querySchema = PAGINATION_QUERY_SCHEMA.extend({
  types: z.preprocess(
    val => transformIntoArray(val),
    z.array(z.enum(CELESTIAL_BODY_TYPES)).optional()
  ),
  search: z.coerce.string().toLowerCase().optional()
})

export default defineEventHandler(async (event): Promise<PaginatedApiResult<CelestialBodyWithRelations>> => {
  const { types, search, page, pageSize } = await getValidatedQuery(event, querySchema.parse)

  const whereClause = and(
    types ? inArray(catalogObjects.type, types) : undefined,
    search ? like(catalogObjects.name, `%${search}%`) : undefined
  )

  const bodyColumns = getTableColumns(solarSystemBodies)
  const objectColumns = getTableColumns(catalogObjects)

  const [bodyRows, totalResult] = await Promise.all([
    db
      .select({
        ...objectColumns,
        ...bodyColumns
      })
      .from(solarSystemBodies)
      .innerJoin(catalogObjects, eq(solarSystemBodies.objectId, catalogObjects.id))
      .where(whereClause)
      .orderBy(
        SQL_ORDER_BODY_TYPE,
        asc(solarSystemBodies.semimajorAxisKm),
        asc(catalogObjects.name)
      )
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ total: count() })
      .from(solarSystemBodies)
      .innerJoin(catalogObjects, eq(solarSystemBodies.objectId, catalogObjects.id))
      .where(whereClause)
  ])

  const bodies = bodyRows as CelestialBody[]
  const bodyIds = bodies.map(body => body.id)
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
    data: bodies.map((body) => {
      const rings = ringsByBodyId.get(body.id)
      return rings?.length ? { ...body, rings } : body
    }),
    total
  }
})
