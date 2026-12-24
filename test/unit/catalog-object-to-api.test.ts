import { describe, expect, it } from 'vitest'

import { mapCatalogRowToDetail } from '../../server/mappers/api/catalog-object-to-api'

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

describe('mapCatalogRowToDetail', () => {
  it('flattens the solar system row and attaches rings when present', () => {
    const ring = {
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

    expect(mapCatalogRowToDetail({ object, solar, star: null })).toMatchObject({
      id: 1,
      name: 'Test',
      meanRadiusKm: 6371,
      densityGCm3: 5.51
    })
    expect(mapCatalogRowToDetail({ object, solar, star: null })).not.toHaveProperty('rings')
    expect(mapCatalogRowToDetail({ object, solar, star: null }, [ring])).toMatchObject({ rings: [ring] })
  })

  it('nests the star row under star and ignores rings', () => {
    const detail = mapCatalogRowToDetail({ object: { ...object, type: 'Star' }, solar: null, star }, [])
    expect(detail).toMatchObject({ id: 1, name: 'Test', star: { spectralType: 'G2V' } })
    expect(detail).not.toHaveProperty('rings')
  })
})
