import { RingGeometry } from 'three'

/**
 * A flat annulus whose UVs run radially, so a 1D strip samples once from the
 * inner edge (u = 0) to the outer edge (u = 1).
 */
export function createRingGeometry(inner: number, outer: number, segments = 192) {
  const geometry = new RingGeometry(inner, outer, segments, 1)
  const position = geometry.getAttribute('position')
  const uv = geometry.getAttribute('uv')

  for (let i = 0; i < position.count; i++) {
    const radius = Math.hypot(position.getX(i), position.getY(i))
    uv.setXY(i, (radius - inner) / (outer - inner), 0.5)
  }

  uv.needsUpdate = true

  return geometry
}
