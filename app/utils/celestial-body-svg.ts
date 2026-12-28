import type { CelestialBody, PlanetRing } from '~~/shared/types/db'

import { seededRandom } from './seeded-random'

export type CelestialBodySvgType = 'star' | 'terrestrial' | 'gas' | 'irregular'

export type CelestialBodySvgProps = {
  type: CelestialBodySvgType
  color?: string
  secondaryColor?: string
  seed?: number
  rings?: {
    outerRatio: number
    widthRatio: number
  }
}

/**
 * Small moons are irregular in the dataset (all known irregular ones are below
 * 300 km). Comets and asteroids are irregular regardless of size, and a missing
 * radius (0 km) is treated as an unknown small body.
 */
const IRREGULAR_MOON_MAX_RADIUS = 300
const GAS_GIANT_MIN_RADIUS_KM = 10_000
const RANDOM_GAS_RING_CHANCE = 0.33

/**
 * Hard coded colors for solar system planets and sun because we actually know how they look like.
 */
const CELESTIAL_PALETTE: Record<string, { color: string, secondaryColor: string }> = {
  sun: { color: '#f59e0b', secondaryColor: '#f97316' },
  mercury: { color: '#9ca3af', secondaryColor: '#4b5563' },
  venus: { color: '#e7c07b', secondaryColor: '#b45309' },
  earth: { color: '#3b82f6', secondaryColor: '#16a34a' },
  mars: { color: '#dc6a4a', secondaryColor: '#7f1d1d' },
  jupiter: { color: '#d9a066', secondaryColor: '#8b5e3c' },
  saturn: { color: '#e3c28b', secondaryColor: '#a16207' },
  uranus: { color: '#7dd3fc', secondaryColor: '#38bdf8' },
  neptune: { color: '#3b82f6', secondaryColor: '#1d4ed8' }
}

/**
 * Determines the SVG type to display for a celestial body based on its type and radius.
 * @param bodyType Body type in the catalog.
 * @param meanRadiusKm Body radius in km.
 * @returns The SVG type for the celestial body.
 */
function getBodySvgType(bodyType: CelestialBodyType, meanRadiusKm: number): CelestialBodySvgType {
  if (bodyType === 'Star') {
    return 'star'
  } else if (
    meanRadiusKm <= 0
    || bodyType === 'Asteroid'
    || bodyType === 'Comet'
    || (bodyType === 'Moon' && meanRadiusKm < IRREGULAR_MOON_MAX_RADIUS)
  ) {
    return 'irregular'
  } else if (bodyType === 'Planet' && meanRadiusKm > GAS_GIANT_MIN_RADIUS_KM) {
    return 'gas'
  }

  return 'terrestrial'
}

function getBodySvgPalette(slug: string, bodyType: CelestialBodyType): { color: string, secondaryColor: string } {
  const hardCodedPalette = CELESTIAL_PALETTE[slug]
  if (hardCodedPalette) {
    return hardCodedPalette
  } else if (bodyType === 'Star') {
    return { color: '#f59e0b', secondaryColor: '#f97316' }
  } else {
    return { color: '#94a3b8', secondaryColor: '#0f172a' }
  }
}

function getBodySvgRingProps(
  svgBodyType: CelestialBodySvgType,
  meanRadiusKm: number,
  seed: number,
  rings?: Pick<PlanetRing, 'innerRadiusKm' | 'outerRadiusKm'>[]
): CelestialBodySvgProps['rings'] | undefined {
  if (rings?.length) {
    const innerKm = Math.min(...rings.map(ring => ring.innerRadiusKm))
    const outerKm = Math.max(...rings.map(ring => ring.outerRadiusKm))
    return {
      outerRatio: meanRadiusKm > 0 ? outerKm / meanRadiusKm : 3,
      widthRatio: meanRadiusKm > 0 ? Math.max(outerKm - innerKm, 0) / meanRadiusKm : 0.8
    }
  } else if (svgBodyType === 'gas' && seededRandom(seed, 97) < RANDOM_GAS_RING_CHANCE) {
    return {
      outerRatio: 1.8 + seededRandom(seed, 101) * 6,
      widthRatio: 0.3 + seededRandom(seed, 103) * 2.2
    }
  }
}

/**
 * Maps a catalog body to the props of its flat SVG model.
 * When no ring data is available, gas giants get pseudo-random rings deterministically.
 */
export function getCelestialBodySvgProps(
  body: Pick<CelestialBody, 'slug' | 'type' | 'meanRadiusKm'> & {
    rings?: Pick<PlanetRing, 'innerRadiusKm' | 'outerRadiusKm'>[]
  }
): CelestialBodySvgProps {
  const { slug, type: bodyType, meanRadiusKm, rings: ringRows } = body

  const type = getBodySvgType(bodyType, meanRadiusKm)
  const palette = getBodySvgPalette(slug, bodyType)
  const seed = [...slug].reduce((sum, char) => sum + char.codePointAt(0)!, 0)
  const rings = getBodySvgRingProps(type, meanRadiusKm, seed, ringRows)

  return {
    type,
    ...palette,
    seed,
    rings
  }
}
