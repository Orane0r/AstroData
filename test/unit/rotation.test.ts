import { describe, expect, it } from 'vitest'
import { DEFAULT_ROTATION_PERIOD_SECONDS, SIMULATED_HOURS_PER_SECOND, displayTilt, rotationAngularSpeed } from '../../shared/utils/rotation'

/** On-screen period, in seconds, derived from the angular speed. */
function screenPeriod(periodHours: number | null | undefined): number {
  return (2 * Math.PI) / Math.abs(rotationAngularSpeed(periodHours))
}

/**
 * `rotationAngularSpeed` feeds the render loop, so a wrong factor here is a body
 * that turns at the wrong speed on screen (it was the 144 Hz bug of
 * `OrbitControls.autoRotate`).
 */
describe('rotationAngularSpeed', () => {
  it('turns the Earth once per ~24 s and Jupiter once per ~10 s at 1 h/s', () => {
    expect(screenPeriod(23.9345)).toBeCloseTo(23.9345, 10)
    expect(screenPeriod(9.925)).toBeCloseTo(9.925, 10)
  })

  it('keeps the sign so retrograde bodies turn backwards', () => {
    expect(rotationAngularSpeed(-17.24)).toBeLessThan(0)
    expect(rotationAngularSpeed(-17.24)).toBeCloseTo(-rotationAngularSpeed(17.24), 12)
    // Venus: 243 days, still on the real-time scale.
    expect(screenPeriod(-5832.5)).toBeCloseTo(5832.5, 10)
  })

  it('falls back to a slow default when the period is unknown', () => {
    for (const unknown of [0, null, undefined]) {
      expect(rotationAngularSpeed(unknown)).toBeGreaterThan(0)
      expect(screenPeriod(unknown)).toBeCloseTo(DEFAULT_ROTATION_PERIOD_SECONDS, 10)
    }
  })

  it('bounds absurd periods instead of freezing or blurring the body', () => {
    expect(screenPeriod(0.001)).toBe(2)
    expect(screenPeriod(100_000)).toBe(6 * 60 * 60)
  })

  it('keeps the real-time scale in one place', () => {
    expect(SIMULATED_HOURS_PER_SECOND).toBe(1)
  })
})

/**
 * The dataset stores an obliquity in `[0, 180]`, while the sign of the rotation
 * period already carries the retrograde direction: applying both would cancel.
 */
describe('displayTilt', () => {
  it('keeps a prograde obliquity as is', () => {
    expect(displayTilt(23.4393)).toBeCloseTo(23.4393, 10)
    expect(displayTilt(3.12)).toBeCloseTo(3.12, 10)
  })

  it('folds an obliquity above 90° instead of flipping the spin', () => {
    expect(displayTilt(97.77)).toBeCloseTo(82.23, 10)
    expect(displayTilt(177.36)).toBeCloseTo(2.64, 10)
    expect(displayTilt(122.53)).toBeCloseTo(57.47, 10)
  })

  it('has no tilt when the dataset has no value', () => {
    expect(displayTilt(0)).toBe(0)
    expect(displayTilt(null)).toBe(0)
    expect(displayTilt(undefined)).toBe(0)
  })
})
