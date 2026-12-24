import { describe, expect, it } from 'vitest'

import { Unit } from '../../shared/types/unit'
import { mapCatalogRowToCatalog } from '../../server/mappers/api/catalog-object-to-api'

const object = {
  id: 1,
  parentId: null,
  name: 'Test',
  slug: 'test',
  type: 'Planet' as const,
  imageUrl: null,
  wikipedia: null
}

const solar = {
  objectId: 1,
  meanRadiusKm: 6371,
  massKg: 5.97e24,
  volumeKm3: 1.08e12,
  densityGCm3: 5.51,
  gravityMS2: 9.81,
  averageTemperatureK: 288,
  sideralOrbitDays: 365.25,
  sideralRotationHours: 23.93,
  axialTiltDeg: 23.44,
  semimajorAxisKm: 149598023,
  alternativeName: null
}

const star = {
  objectId: 1,
  hygId: 42,
  hip: null,
  hd: null,
  hr: null,
  gliese: null,
  bayer: null,
  flamsteed: null,
  constellation: null,
  raDeg: 0,
  decDeg: 0,
  distancePc: 10,
  pmRaMasYr: null,
  pmDecMasYr: null,
  radialVelocityKmS: null,
  apparentMag: 5,
  absoluteMag: 5,
  luminositySolar: 1,
  spectralType: 'G2V',
  colorIndexBv: 0.65,
  temperatureK: 5772,
  radiusSolar: 1,
  massSolar: 1,
  variableDesignation: null,
  varMinMag: null,
  varMaxMag: null
}

describe('mapCatalogRowToCatalog', () => {
  it('maps a solar system body with kg, km and km3 units', () => {
    expect(mapCatalogRowToCatalog({ object, solar, star: null })).toMatchObject({
      radius: { value: 6371, unit: Unit.Kilometer },
      mass: { value: 5.97e24, unit: Unit.Kilogram },
      volume: { value: 1.08e12, unit: Unit.CubicKilometer }
    })
  })

  it('maps a star with solar radius and solar mass units', () => {
    expect(mapCatalogRowToCatalog({ object: { ...object, type: 'Star' }, solar: null, star })).toMatchObject({
      radius: { value: 1, unit: Unit.SolarRadius },
      mass: { value: 1, unit: Unit.SolarMass },
      volume: null
    })
  })

  it('prefers the solar system row for a shared body like the Sun', () => {
    expect(mapCatalogRowToCatalog({ object: { ...object, type: 'Star' }, solar, star })).toMatchObject({
      radius: { value: 6371, unit: Unit.Kilometer },
      mass: { value: 5.97e24, unit: Unit.Kilogram },
      volume: { value: 1.08e12, unit: Unit.CubicKilometer }
    })
  })

  it('omits rings when empty and includes them when present', () => {
    expect(mapCatalogRowToCatalog({ object, solar, star: null })).not.toHaveProperty('rings')
    expect(mapCatalogRowToCatalog({ object, solar, star: null }, [
      {
        id: 1,
        bodyId: 1,
        name: 'Ring',
        innerRadiusKm: 10,
        outerRadiusKm: 20,
        thickness: null,
        opticalDepth: null,
        albedo: null,
        surfaceDensity: null,
        eccentricity: null,
        inclination: null,
        notes: null
      }
    ])).toHaveProperty('rings')
  })
})
