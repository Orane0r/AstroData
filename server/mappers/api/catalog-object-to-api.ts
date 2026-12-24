import type { CatalogObject, PlanetRing, SolarSystemBody, Star } from '~~/shared/types/db'

import type { CelestialBodyCatalog } from '~~/shared/types/api'
import { Unit } from '../../../shared/types/unit'

// TODO relire

export type CatalogRow = {
  object: CatalogObject
  solar: SolarSystemBody | null
  star: Star | null
}

/**
 * Flattens a catalog row into a source-agnostic item, keeping the unit of each
 * indicator (a star mass is stored in solar masses, a body mass in kilograms).
 */
export function mapCatalogRowToCatalog(row: CatalogRow, rings?: PlanetRing[]): CelestialBodyCatalog {
  const { object, solar, star } = row

  const radius: CelestialBodyCatalog['radius'] = solar
    ? { value: solar.meanRadiusKm, unit: Unit.Kilometer }
    : star?.radiusSolar != null
      ? { value: star.radiusSolar, unit: Unit.SolarRadius }
      : null

  const mass: CelestialBodyCatalog['mass'] = solar?.massKg != null
    ? { value: solar.massKg, unit: Unit.Kilogram }
    : star?.massSolar != null
      ? { value: star.massSolar, unit: Unit.SolarMass }
      : null

  const volume: CelestialBodyCatalog['volume'] = solar?.volumeKm3 != null
    ? { value: solar.volumeKm3, unit: Unit.CubicKilometer }
    : null

  const catalogItem: CelestialBodyCatalog = {
    id: object.id,
    parentId: object.parentId,
    name: object.name,
    slug: object.slug,
    type: object.type,
    imageUrl: object.imageUrl,
    wikipedia: object.wikipedia,
    radius,
    mass,
    volume
  }

  if (rings?.length) {
    catalogItem.rings = rings
  }

  return catalogItem
}
