import { CELESTIAL_BODY_TYPES, CELESTIAL_BODY_TYPE_ORDER } from '~~/shared/constants/db'
import type { CelestialBodyType } from '~~/shared/types/db'

import { catalogObjects } from '~~/server/db/schema'
import { sql } from 'drizzle-orm'

/**
 * Builds a `CASE` sorting catalog rows by body type using the given ranks.
 */
export function sqlBodyTypeOrder(ranks: Record<CelestialBodyType, number>) {
  return sql`CASE ${catalogObjects.type} ${sql.join(
    CELESTIAL_BODY_TYPES.map(type => sql`WHEN ${type} THEN ${ranks[type]}`),
    sql.raw(' ')
  )} END`
}

export const SQL_ORDER_BODY_TYPE = sqlBodyTypeOrder(CELESTIAL_BODY_TYPE_ORDER)
