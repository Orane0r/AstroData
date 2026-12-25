import { CELESTIAL_BODY_TYPES, CELESTIAL_BODY_TYPE_ORDER } from '~~/shared/constants/db'

import { catalogObjects } from '~~/server/db/schema'
import { sql } from 'drizzle-orm'

export const SQL_ORDER_BODY_TYPE = sql`CASE ${catalogObjects.type} ${sql.join(
  CELESTIAL_BODY_TYPES.map(type => sql`WHEN ${type} THEN ${CELESTIAL_BODY_TYPE_ORDER[type]}`),
  sql.raw(' ')
)} END`
