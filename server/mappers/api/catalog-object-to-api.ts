import type { CatalogObject, PlanetRing, SolarSystemBody, Star } from '~~/shared/types/db'

import type { CelestialBodyDetail } from '~~/shared/types/api'

export type CatalogRow = {
  object: CatalogObject
  solar: SolarSystemBody | null
  star: Star | null
}

/**
 * Flattens a catalog row into the detail shape shared by the list
 * and the `[slug]` endpoint.
 */
export function mapCatalogRowToDetail(row: CatalogRow, rings?: PlanetRing[]): CelestialBodyDetail {
  const { object, solar, star } = row

  if (solar) {
    const detail = { ...object, ...solar }
    return rings?.length ? { ...detail, rings } : detail
  }

  return { ...object, star: star! }
}
