import { and, asc, count, inArray, like } from 'drizzle-orm'

import { CELESTIAL_BODY_TYPES } from '~~/shared/constants/db'
import { PAGINATION_QUERY_SCHEMA } from '~~/server/utils/schemas'
import type { CelestialBodyWithRelations, PaginatedApiResult } from '~~/shared/types/api'
import type { CelestialBody, PlanetRing } from '~~/shared/types/db'
import { SQL_ORDER_BODY_TYPE } from '~~/server/utils/sql'
import { celestialBodies } from '~~/server/db/schema'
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
    types ? inArray(celestialBodies.type, types) : undefined,
    search ? like(celestialBodies.name, `%${search}%`) : undefined
  )

  const [bodyRows, totalResult] = await Promise.all([
    db.query.celestialBodies.findMany({
      where: whereClause,
      orderBy: [
        SQL_ORDER_BODY_TYPE,
        asc(celestialBodies.semimajorAxis),
        asc(celestialBodies.name)
      ],
      limit: pageSize,
      offset: (page - 1) * pageSize,
      with: {
        rings: true
      }
    }),
    db.select({ total: count() }).from(celestialBodies).where(whereClause)
  ])

  const bodies = bodyRows as (CelestialBody & { rings: PlanetRing[] })[]
  const total = totalResult[0]?.total ?? 0

  return {
    data: bodies.map((body) => {
      const { rings, ...rest } = body
      return rings.length > 0 ? { ...rest, rings } : rest
    }),
    total
  }
})
