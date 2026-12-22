import type { catalogObjects, planetRings, solarSystemBodies, stars } from './../../server/db/schema'

export type CatalogObject = typeof catalogObjects.$inferSelect
export type NewCatalogObject = typeof catalogObjects.$inferInsert

export type SolarSystemBody = typeof solarSystemBodies.$inferSelect
export type NewSolarSystemBody = typeof solarSystemBodies.$inferInsert

export type CelestialBody = CatalogObject & SolarSystemBody
export type NewCelestialBody = NewCatalogObject & Omit<NewSolarSystemBody, 'objectId'>

export type Star = typeof stars.$inferSelect
export type NewStar = typeof stars.$inferInsert

export type PlanetRing = typeof planetRings.$inferSelect
export type NewPlanetRing = typeof planetRings.$inferInsert

export type CelestialBodyType = CatalogObject['type']
