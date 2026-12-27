import type { CelestialBody, PlanetRing } from '~~/shared/types/db'

import { seededRandom } from './seeded-random'

export type CelestialBodySvgType = 'star' | 'terrestrial' | 'gas' | 'irregular'

// TODO revoir le code et si c'est possible de faire du refactoring/de mettre les méthodes mathématiques dans un même fichier
export type CelestialBodySvgProps = {
  type: CelestialBodySvgType
  color: string
  secondaryColor: string
  seed: number
  hasRings: boolean
  ringOuterRatio?: number
  ringWidthRatio?: number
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
 * Maps a catalog body to the props of its flat SVG model.
 * When no ring data is available, gas giants get pseudo-random rings deterministically.
 */
export function getCelestialBodySvgProps(
  body: Pick<CelestialBody, 'slug' | 'type' | 'meanRadiusKm'> & {
    rings?: Pick<PlanetRing, 'innerRadiusKm' | 'outerRadiusKm'>[]
  }
): CelestialBodySvgProps {
  const { slug, type: bodyType, meanRadiusKm, rings } = body
  let type: CelestialBodySvgType = 'terrestrial'
  if (bodyType === 'Star') {
    type = 'star'
  } else if (
    meanRadiusKm <= 0
    || bodyType === 'Asteroid'
    || bodyType === 'Comet'
    || (bodyType === 'Moon' && meanRadiusKm < IRREGULAR_MOON_MAX_RADIUS)
  ) {
    type = 'irregular'
  } else if (bodyType === 'Planet' && meanRadiusKm > GAS_GIANT_MIN_RADIUS_KM) {
    type = 'gas'
  }

  const palette = CELESTIAL_PALETTE[slug]
    ?? bodyType === 'Star'
    ? { color: '#f59e0b', secondaryColor: '#f97316' }
    : { color: '#94a3b8', secondaryColor: '#0f172a' }
  const seed = [...slug].reduce((sum, char) => sum + char.codePointAt(0)!, 0)

  let hasRings = false
  let ringOuterRatio: number | undefined
  let ringWidthRatio: number | undefined

  if (rings?.length) {
    const innerKm = Math.min(...rings.map(ring => ring.innerRadiusKm))
    const outerKm = Math.max(...rings.map(ring => ring.outerRadiusKm))
    hasRings = true
    ringOuterRatio = meanRadiusKm > 0 ? outerKm / meanRadiusKm : 3
    ringWidthRatio = meanRadiusKm > 0 ? Math.max(outerKm - innerKm, 0) / meanRadiusKm : 0.8
  } else if (type === 'gas' && seededRandom(seed, 97) < RANDOM_GAS_RING_CHANCE) {
    hasRings = true
    ringOuterRatio = 1.8 + seededRandom(seed, 101) * 6
    ringWidthRatio = 0.3 + seededRandom(seed, 103) * 2.2
  }

  return {
    type,
    color: palette.color,
    secondaryColor: palette.secondaryColor,
    seed,
    hasRings,
    ringOuterRatio,
    ringWidthRatio
  }
}
