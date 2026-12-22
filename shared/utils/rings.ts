import type { PlanetRing } from '../types/db'

export type RingRadii = {
  inner: number
  outer: number
}

/**
 * Radii in body radii (the viewer's unit) for the rings covered by a texture.
 * The 3D model scales every body to a sphere of radius 1, whose real radius is `meanRadiusKm`.
 */
export function ringGeometryRadii(
  rings: Pick<PlanetRing, 'name' | 'innerRadiusKm' | 'outerRadiusKm'>[],
  covers: string[],
  bodyRadiusKm: number
): RingRadii | null {
  if (!bodyRadiusKm) {
    return null
  }

  const selected = rings.filter(ring => covers.includes(ring.name))
  if (selected.length === 0) {
    return null
  }

  const innerKm = Math.min(...selected.map(ring => ring.innerRadiusKm))
  const outerKm = Math.max(...selected.map(ring => ring.outerRadiusKm))

  if (outerKm <= innerKm) {
    return null
  }

  return { inner: innerKm / bodyRadiusKm, outer: outerKm / bodyRadiusKm }
}
