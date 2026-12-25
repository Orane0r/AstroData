import type { PlanetRingData } from '../../types/planet-ring'
import type { NewPlanetRing } from '~~/shared/types/db'

/**
 * Turns a ring dataset entry into a database row.
 * @param ring Ring data from `server/data/planet_rings.json`.
 * @param bodyId Id of the body the ring belongs to.
 * @returns Cleaned and mapped data.
 */
export function mapPlanetRingDataToDb(ring: PlanetRingData, bodyId: number): NewPlanetRing {
  return {
    bodyId,
    name: ring.name,
    innerRadiusKm: ring.innerRadiusKm,
    outerRadiusKm: ring.outerRadiusKm,
    thickness: ring.thickness,
    opticalDepth: ring.opticalDepth,
    albedo: ring.albedo,
    surfaceDensity: ring.surfaceDensity,
    eccentricity: ring.eccentricity,
    inclination: ring.inclination,
    notes: ring.notes
  }
}
