import { describe, expect, it } from 'vitest'
import { ringGeometryRadii } from '../../shared/utils/rings'
import { mapPlanetRingDataToDb } from '../../server/mappers/planet-ring-to-db'

const SATURN = [
  { name: 'D ring', innerRadius: 66900, outerRadius: 74510 },
  { name: 'C ring', innerRadius: 74658, outerRadius: 91975 },
  { name: 'B ring', innerRadius: 91975, outerRadius: 117507 },
  { name: 'A ring', innerRadius: 122340, outerRadius: 136780 },
  { name: 'F ring', innerRadius: 139826, outerRadius: 139826 }
]

const COVERS = ['D ring', 'C ring', 'B ring', 'A ring', 'F ring']

describe('ringGeometryRadii', () => {
  it('scales the covered rings on the mean radius', () => {
    const radii = ringGeometryRadii(SATURN, COVERS, 58232)

    expect(radii?.inner).toBeCloseTo(66900 / 58232, 5)
    expect(radii?.outer).toBeCloseTo(139826 / 58232, 5)
  })

  it('ignores rings the texture does not cover', () => {
    const radii = ringGeometryRadii(
      [...SATURN, { name: 'E ring', innerRadius: 180000, outerRadius: 480000 }],
      COVERS,
      58232
    )

    expect(radii?.outer).toBeCloseTo(139826 / 58232, 5)
  })

  it('returns null when nothing matches or the body radius is missing', () => {
    expect(ringGeometryRadii(SATURN, ['Z ring'], 58232)).toBeNull()
    expect(ringGeometryRadii(SATURN, COVERS, 0)).toBeNull()
  })

  it('returns null when the covered rings have no width', () => {
    const single = [{ name: 'F ring', innerRadius: 139826, outerRadius: 139826 }]

    expect(ringGeometryRadii(single, ['F ring'], 58232)).toBeNull()
  })
})

describe('mapPlanetRingDataToDb', () => {
  it('renames the source radius fields onto the db columns', () => {
    const row = mapPlanetRingDataToDb({
      name: 'D ring',
      innerRadiusKm: 66900,
      outerRadiusKm: 74510,
      thickness: null,
      opticalDepth: '10^-5',
      albedo: null,
      surfaceDensity: null,
      eccentricity: null,
      inclination: null,
      notes: null
    }, 42)

    expect(row).toMatchObject({
      bodyId: 42,
      name: 'D ring',
      innerRadius: 66900,
      outerRadius: 74510
    })
  })
})
