/**
 * Generate migrations : npx nuxt db generate
 * Apply migrations : npx nuxt db migrate
 */

import { int, real, sqliteTable, text } from 'drizzle-orm/sqlite-core'

import type { AnySQLiteColumn } from 'drizzle-orm/sqlite-core'
import { CELESTIAL_BODY_TYPES } from '~~/shared/constants/db'
import { relations } from 'drizzle-orm'

export const celestialBodies = sqliteTable('celestial_bodies', {
  id: int().primaryKey({ autoIncrement: true }),
  parentId: int().references(
    (): AnySQLiteColumn => celestialBodies.id
  ),
  name: text().notNull(),
  /**
   * Public identifier used in URLs.
   */
  slug: text().notNull().unique(),
  type: text({
    enum: CELESTIAL_BODY_TYPES
  }).notNull(),
  // km
  meanRadius: int().notNull(),
  // kg
  massValue: real(),
  massExponent: int(),
  // km**3
  volumeValue: real(),
  volumeExponent: int(),
  // m/s**-2
  density: real().notNull(),
  gravity: real().notNull(),
  // K
  averageTemperature: int().notNull(),
  // days
  sideralOrbit: real().notNull(),
  // hours
  sideralRotation: real().notNull(),
  // degrees
  axialTilt: real().notNull(),
  // km
  semimajorAxis: real().notNull().default(0),
  alternativeName: text(),
  imageUrl: text(),
  wikipedia: text()
})

export const planetRings = sqliteTable('planet_rings', {
  id: int().primaryKey({ autoIncrement: true }),
  bodyId: int().notNull().references(() => celestialBodies.id, { onDelete: 'cascade' }),
  name: text().notNull(),
  // km
  innerRadius: real().notNull(),
  // km
  outerRadius: real().notNull(),
  thickness: text(),
  opticalDepth: text(),
  albedo: text(),
  surfaceDensity: text(),
  eccentricity: text(),
  inclination: text(),
  notes: text()
})

export const celestialBodiesRelations = relations(celestialBodies, ({ one, many }) => ({
  parent: one(celestialBodies, {
    fields: [celestialBodies.parentId],
    references: [celestialBodies.id],
    relationName: 'parent'
  }),

  children: many(celestialBodies, {
    relationName: 'parent'
  }),

  rings: many(planetRings)
}))

export const planetRingsRelations = relations(planetRings, ({ one }) => ({
  body: one(celestialBodies, {
    fields: [planetRings.bodyId],
    references: [celestialBodies.id]
  })
}))

/**
 * Tracks the migration (and seed data version) the database was last seeded with.
 * Used to re-seed automatically after a migration.
 */
export const seedState = sqliteTable('seed_state', {
  id: int().primaryKey(),
  lastMigration: text().notNull(),
  seedVersion: int().notNull(),
  seededAt: int().notNull()
})
