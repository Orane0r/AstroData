import type { celestialBodies, planetRings } from './../../server/db/schema'

export type CelestialBody = typeof celestialBodies.$inferSelect
export type NewCelestialBody = typeof celestialBodies.$inferInsert

export type PlanetRing = typeof planetRings.$inferSelect
export type NewPlanetRing = typeof planetRings.$inferInsert

export type CelestialBodyType = CelestialBody['type']
