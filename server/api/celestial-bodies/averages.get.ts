import { and, count, eq, isNotNull } from 'drizzle-orm'

import { CELESTIAL_BODY_TYPES } from '~~/shared/constants/db'
import type { CelestialBodyAverages } from '~~/shared/types/api'
import type { H3Event } from 'h3'
import { catalogObjects, solarSystemBodies } from '~~/server/db/schema'
import { db } from 'hub:db'
import { z } from 'zod'

const querySchema = z.object({
  type: z.enum(CELESTIAL_BODY_TYPES)
})

function average(values: number[]): number | null {
  if (values.length === 0) return null
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

export default defineEventHandler(async (event: H3Event): Promise<CelestialBodyAverages> => {
  const { type } = await getValidatedQuery(event, querySchema.parse)

  const [bodies, moonCounts] = await Promise.all([
    db
      .select({
        objectId: solarSystemBodies.objectId,
        massKg: solarSystemBodies.massKg,
        meanRadiusKm: solarSystemBodies.meanRadiusKm,
        gravityMS2: solarSystemBodies.gravityMS2,
        averageTemperatureK: solarSystemBodies.averageTemperatureK
      })
      .from(solarSystemBodies)
      .innerJoin(catalogObjects, eq(solarSystemBodies.objectId, catalogObjects.id))
      .where(eq(catalogObjects.type, type)),
    db
      .select({
        parentId: catalogObjects.parentId,
        count: count()
      })
      .from(catalogObjects)
      .where(and(eq(catalogObjects.type, 'Moon'), isNotNull(catalogObjects.parentId)))
      .groupBy(catalogObjects.parentId)
  ])

  const moonCountsByParentId = new Map<number, number>()
  for (const row of moonCounts) {
    if (row.parentId !== null) {
      moonCountsByParentId.set(row.parentId, row.count)
    }
  }

  const averages: CelestialBodyAverages['data'] = {
    massKg: average(bodies.flatMap(body => body.massKg == null ? [] : [body.massKg])),
    meanRadiusKm: average(bodies.map(body => body.meanRadiusKm)),
    gravityMS2: average(bodies.map(body => body.gravityMS2)),
    averageTemperatureK: average(bodies.flatMap(body => body.averageTemperatureK == null ? [] : [body.averageTemperatureK])),
    moons: average(bodies.map(body => moonCountsByParentId.get(body.objectId) ?? 0))
  }

  return { count: bodies.length, data: averages }
})
