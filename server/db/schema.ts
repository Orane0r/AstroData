/**
 * Generate migrations : npx nuxt db generate
 * Apply migrations : npx nuxt db migrate
 */

import { int, real, sqliteTable, text } from 'drizzle-orm/sqlite-core'

import type { AnySQLiteColumn } from 'drizzle-orm/sqlite-core'
import { CELESTIAL_BODY_TYPES } from '~~/shared/constants/db'
import { relations } from 'drizzle-orm'

export const catalogObjects = sqliteTable('catalog_objects', {
  id: int().primaryKey({ autoIncrement: true }),
  parentId: int().references(
    (): AnySQLiteColumn => catalogObjects.id
  ),
  name: text().notNull(),
  /**
   * Public identifier used in URLs, unique across every catalog family.
   */
  slug: text().notNull().unique(),
  type: text({
    enum: CELESTIAL_BODY_TYPES
  }).notNull(),
  imageUrl: text(),
  wikipedia: text()
})

export const solarSystemBodies = sqliteTable('solar_system_bodies', {
  objectId: int().primaryKey().references(() => catalogObjects.id, { onDelete: 'cascade' }),
  meanRadiusKm: real().notNull(),
  massKg: real(),
  volumeKm3: real(),
  densityGCm3: real().notNull(),
  gravityMS2: real().notNull(),
  averageTemperatureK: real().notNull(),
  sideralOrbitDays: real().notNull(),
  sideralRotationHours: real().notNull(),
  axialTiltDeg: real().notNull(),
  semimajorAxisKm: real().notNull().default(0),
  alternativeName: text()
})

export const stars = sqliteTable('stars', {
  objectId: int().primaryKey().references(() => catalogObjects.id, { onDelete: 'cascade' }),
  /**
   * True for the Sun (HYG id 0), which is both the solar system's central star
   * and an entry in the HYG star catalog.
   */
  inSolarSystem: int({ mode: 'boolean' }).notNull().default(false),
  /**
   * Primary key from `stars.csv` (HYG database), kept to trace/re-import it.
   */
  hygId: int().notNull().unique(),
  hip: int(),
  hd: int(),
  hr: int(),
  gliese: text(),
  bayer: text(),
  flamsteed: int(),
  constellation: text(),
  raDeg: real().notNull(),
  decDeg: real().notNull(),
  distancePc: real(),
  pmRaMasYr: real(),
  pmDecMasYr: real(),
  radialVelocityKmS: real(),
  apparentMag: real().notNull(),
  absoluteMag: real().notNull(),
  luminositySolar: real().notNull(),
  spectralType: text(),
  colorIndexBv: real(),
  /**
   * Derived estimates computed at seed time; nullable when not computable.
   */
  temperatureK: real(),
  radiusSolar: real(),
  massSolar: real(),
  variableDesignation: text(),
  varMinMag: real(),
  varMaxMag: real()
})

export const planetRings = sqliteTable('planet_rings', {
  id: int().primaryKey({ autoIncrement: true }),
  bodyId: int().notNull().references(() => solarSystemBodies.objectId, { onDelete: 'cascade' }),
  name: text().notNull(),
  innerRadiusKm: real().notNull(),
  outerRadiusKm: real().notNull(),
  thickness: text(),
  opticalDepth: text(),
  albedo: text(),
  surfaceDensity: text(),
  eccentricity: text(),
  inclination: text(),
  notes: text()
})

export const catalogObjectsRelations = relations(catalogObjects, ({ one, many }) => ({
  parent: one(catalogObjects, {
    fields: [catalogObjects.parentId],
    references: [catalogObjects.id],
    relationName: 'parent'
  }),

  children: many(catalogObjects, {
    relationName: 'parent'
  }),

  solarSystemBody: one(solarSystemBodies),

  star: one(stars)
}))

export const solarSystemBodiesRelations = relations(solarSystemBodies, ({ one, many }) => ({
  object: one(catalogObjects, {
    fields: [solarSystemBodies.objectId],
    references: [catalogObjects.id]
  }),

  rings: many(planetRings)
}))

export const starsRelations = relations(stars, ({ one }) => ({
  object: one(catalogObjects, {
    fields: [stars.objectId],
    references: [catalogObjects.id]
  })
}))

export const planetRingsRelations = relations(planetRings, ({ one }) => ({
  body: one(solarSystemBodies, {
    fields: [planetRings.bodyId],
    references: [solarSystemBodies.objectId]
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
