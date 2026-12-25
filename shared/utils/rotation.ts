/**
 * Rotation periods come from `solar_system_bodies.sideralRotationHours`: hours of real
 * time for one turn, negative for a retrograde body, `0` when the source has no
 * value (the Sun, most small moons).
 */

/**
 * Hours of simulated time per second of animation: with `1`, the Earth
 * (23.93 h) turns in ~24 s on screen and Jupiter (9.925 h) in ~10 s.
 */
export const SIMULATED_HOURS_PER_SECOND = 1

/** On-screen period used when the dataset has no rotation period (`0`). */
export const DEFAULT_ROTATION_PERIOD_SECONDS = 200

/**
 * Bounds on the on-screen period, so a corrupt value cannot freeze the body or
 * spin it into a blur. Inert on the current dataset: the fastest textured body
 * is Haumea (3.92 s) and the slowest is Venus (5 832 s).
 */
const MIN_PERIOD_SECONDS = 2
const MAX_PERIOD_SECONDS = 6 * 60 * 60

/**
 * Angular speed of the body in radians per second, negative when retrograde.
 *
 * `ViewerBodySphere` multiplies it by the delta time of the render loop, so the
 * spin is frame-rate independent. Do not go back to `OrbitControls.autoRotate`:
 * the three-stdlib copy used by cientos treats `autoRotateSpeed` as an angle per
 * frame (it assumes 60 fps), which doubles the speed on a 144 Hz screen and
 * ignores `delta`.
 * @param periodHours Rotation period in hours, from `solar_system_bodies.sideralRotationHours`.
 */
export function rotationAngularSpeed(periodHours: number | null | undefined): number {
  const periodSeconds = periodHours
    ? Math.min(MAX_PERIOD_SECONDS, Math.max(
        MIN_PERIOD_SECONDS,
        Math.abs(periodHours) / SIMULATED_HOURS_PER_SECOND
      ))
    : DEFAULT_ROTATION_PERIOD_SECONDS
  const direction = periodHours && periodHours < 0 ? -1 : 1

  return direction * (2 * Math.PI) / periodSeconds
}

/**
 * Axial tilt to apply to the mesh, in degrees, folded into `[0, 90]`.
 *
 * The dataset stores the obliquity in `[0, 180]`. Above 90° the pole is already
 * flipped, which is the same fact as a negative `sideralRotation`: applying both
 * would cancel each other, and Venus (177.36° with a negative period) would look
 * prograde. Folding keeps the magnitude of the tilt and lets the sign of the
 * period carry the direction.
 * @param degrees Axial tilt in degrees, from `solar_system_bodies.axialTiltDeg`.
 */
export function displayTilt(degrees: number | null | undefined): number {
  if (!degrees) {
    return 0
  }

  const folded = Math.abs(degrees) % 180

  return folded > 90 ? 180 - folded : folded
}
