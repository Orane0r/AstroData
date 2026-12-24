import type { CatalogObject, CelestialBody, CelestialBodyType, PlanetRing, Star } from './db'
import type { Measurement, Unit } from './unit'

export type PaginatedApiResult<T> = {
  data: T[]
  total: number
}

export type CelestialBodyWithRelations = CelestialBody & {
  rings?: PlanetRing[]
}

export type StarCelestialBodyWithRelations = CatalogObject & {
  star: Star
}

export type CelestialBodyDetail = CelestialBodyWithRelations | StarCelestialBodyWithRelations

// TODO revoir
/**
 * Catalog list item, independent of whether the object comes from
 * `solar_system_bodies` or `stars`.
 */
export type CelestialBodyCatalog = {
  id: number
  parentId: number | null
  name: string
  slug: string
  type: CelestialBodyType
  imageUrl: string | null
  wikipedia: string | null
  radius: Measurement<Unit.Kilometer | Unit.SolarRadius> | null
  mass: Measurement<Unit.Kilogram | Unit.SolarMass> | null
  volume: Measurement<Unit.CubicKilometer> | null
  rings?: PlanetRing[]
}

export type CelestialBodyAverages = {
  count: number
  data: {
    massKg: number | null
    meanRadiusKm: number | null
    gravityMS2: number | null
    averageTemperatureK: number | null
    moons: number | null
  }
}

export type CelestialBodyImage = {
  title: string
  description: string
  date: Date
  thumbnail: Image
  fullSize: Image
}

type Image = {
  url: string
  height: number
  width: number
}
