import { describe, expect, it } from 'vitest'
import {
  estimateStarColorHex,
  estimateStarMassSolar,
  estimateStarRadiusSolar,
  estimateStarTemperatureK,
  isMainSequence,
  starColorHexFromTemperatureK
} from '../../shared/utils/astronomy'

const SUN_TEMPERATURE_K = 5756.588112693915

describe('estimateStarTemperatureK', () => {
  it('uses the Ballesteros formula when a B-V color index is available', () => {
    expect(estimateStarTemperatureK(0.656, 'G2V')).toBeCloseTo(SUN_TEMPERATURE_K, 6)
  })

  it('falls back to the spectral class when B-V is missing', () => {
    expect(estimateStarTemperatureK(null, 'G2')).toBeCloseTo(5777.777777777778, 6)
  })

  it('returns null when neither value is usable', () => {
    expect(estimateStarTemperatureK(null, null)).toBeNull()
    expect(estimateStarTemperatureK(Number.NaN, 'D')).toBeNull()
  })
})

describe('estimateStarRadiusSolar', () => {
  it('returns one solar radius for the Sun', () => {
    expect(estimateStarRadiusSolar(1, SUN_TEMPERATURE_K, SUN_TEMPERATURE_K)).toBeCloseTo(1, 10)
  })

  it('returns null when luminosity or temperature is missing', () => {
    expect(estimateStarRadiusSolar(null, SUN_TEMPERATURE_K, SUN_TEMPERATURE_K)).toBeNull()
    expect(estimateStarRadiusSolar(1, null, SUN_TEMPERATURE_K)).toBeNull()
    expect(estimateStarRadiusSolar(1, SUN_TEMPERATURE_K, null)).toBeNull()
    expect(estimateStarRadiusSolar(0, SUN_TEMPERATURE_K, SUN_TEMPERATURE_K)).toBeNull()
  })
})

describe('isMainSequence', () => {
  it('accepts luminosity class V and rejects evolved classes', () => {
    expect(isMainSequence('G2V')).toBe(true)
    expect(isMainSequence('M0V:')).toBe(true)
    expect(isMainSequence('G8III')).toBe(false)
    expect(isMainSequence('F2IV')).toBe(false)
    expect(isMainSequence(null)).toBe(false)
  })
})

describe('estimateStarMassSolar', () => {
  it('returns one solar mass for the Sun', () => {
    expect(estimateStarMassSolar(1, 'G2V')).toBeCloseTo(1, 10)
  })

  it('only estimates masses for main-sequence stars', () => {
    expect(estimateStarMassSolar(20, 'G8III')).toBeNull()
    expect(estimateStarMassSolar(20, 'F5')).toBeNull()
    expect(estimateStarMassSolar(null, 'G2V')).toBeNull()
  })

  it('uses the piecewise mass-luminosity relation', () => {
    expect(estimateStarMassSolar(0.23 * 0.3 ** 2.3, 'M2V')).toBeCloseTo(0.3, 10)
    expect(estimateStarMassSolar(16, 'A0V')).toBeCloseTo(2, 10)
    expect(estimateStarMassSolar(16.000001, 'A0V')).toBeGreaterThan(2)
  })
})

describe('star color', () => {
  it('estimates the Sun color from B-V or temperature', () => {
    expect(starColorHexFromTemperatureK(SUN_TEMPERATURE_K)).toBe('#fff2e6')
    expect(estimateStarColorHex(0.656, 'G2V')).toBe('#fff2e6')
  })

  it('handles hot and cold temperatures', () => {
    expect(starColorHexFromTemperatureK(30000)).toBe('#9fbeff')
    expect(starColorHexFromTemperatureK(2500)).toBe('#ff9f46')
  })

  it('returns null when no temperature can be estimated', () => {
    expect(starColorHexFromTemperatureK(null)).toBeNull()
    expect(starColorHexFromTemperatureK(0)).toBeNull()
    expect(estimateStarColorHex(null, null)).toBeNull()
  })
})
