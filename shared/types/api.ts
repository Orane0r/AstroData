import type { CatalogObject, CelestialBody, PlanetRing, Star } from './db'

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

export type WikipediaDescription = {
  lang: string
  extract: string
}
