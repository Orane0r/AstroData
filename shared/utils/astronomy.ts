/**
 * @fileoverview Estimates stellar properties (temperature, radius, mass, color)
 * from catalog data such as spectral type, B-V color index and luminosity.
 */

import {
  SPECTRAL_SUBCLASS_DEFAULT,
  SPECTRAL_SUBCLASS_MAX,
  SPECTRAL_TEMPERATURE_RANGES
} from '../constants/astronomy'

/**
 * Ballesteros black-body temperature relation:
 * T = 4600 * (1 / (0.92 * (B - V) + 1.7) + 1 / (0.92 * (B - V) + 0.62)).
 * Source: F. J. Ballesteros, "New insights into black bodies",
 * EPL 97, 34008 (2012), https://doi.org/10.1209/0295-5075/97/34008.
 */
const BALLESTEROS_TEMPERATURE_SCALE_K = 4600
const BALLESTEROS_BV_COEFFICIENT = 0.92
const BALLESTEROS_BV_OFFSETS = [1.7, 0.62] as const

/**
 * Leading spectral class letter and optional numeric subclass,
 * e.g. "G2V" matches class "G" and subclass "2".
 */
const SPECTRAL_TYPE_PATTERN = /^([OBAFGKM])\s*(\d+(?:\.\d+)?)?/i

/**
 * Luminosity class V (main sequence / dwarf), as in "G2V" or "M0V:".
 * The letter guards reject "IV" and "VI".
 * Source: Morgan-Keenan spectral classification.
 */
const MAIN_SEQUENCE_LUMINOSITY_CLASS_PATTERN = /(?:^|[^A-Za-z])V(?=$|[:\s])/

/**
 * Mass-luminosity relation for main-sequence stars (L and M in solar units):
 * L = 0.23 * M^2.3 for M < 0.43, L = M^4 for 0.43 < M < 2,
 * L = 1.4 * M^3.5 for M > 2.
 * Sources: Salaris & Cassisi, Evolution of Stars and Stellar Populations
 * (2005) pp. 138-140; Duric, Advanced Astrophysics (2004) p. 19.
 * The high-mass branch is anchored at (2 M_sun, 16 L_sun) to stay continuous
 * with L = M^4 at M = 2, which gives L = sqrt(2) * M^3.5 (~1.414 * M^3.5).
 */
const LOW_MASS_LUMINOSITY_COEFFICIENT = 0.23
const LOW_MASS_EXPONENT = 2.3
const MID_MASS_EXPONENT = 4
const HIGH_MASS_EXPONENT = 3.5
const LOW_MASS_BOUNDARY_SOLAR = 0.43
const MID_MASS_BOUNDARY_SOLAR = 2
const HIGH_MASS_ANCHOR_LUMINOSITY_SOLAR = MID_MASS_BOUNDARY_SOLAR ** MID_MASS_EXPONENT
const LOW_MASS_LUMINOSITY_LIMIT_SOLAR
  = LOW_MASS_LUMINOSITY_COEFFICIENT * LOW_MASS_BOUNDARY_SOLAR ** LOW_MASS_EXPONENT

/**
 * Tanner Helland's temperature-to-sRGB approximation (2012), fitted to
 * Mitchell Charity's CIE 1964 10-degree black-body data.
 * https://tannerhelland.com/2012/09/18/convert-temperature-rgb-algorithm-code.html
 * Curve fits (R^2 > 0.987) intended for 1000-40000 K, not for scientific use.
 * Thresholds and offsets are expressed in units of T / 100 K.
 */
const HELLAND_TEMPERATURE_DIVISOR_K = 100
const HELLAND_BREAKPOINT_TEMP = 66
const HELLAND_RED_GREEN_OFFSET_TEMP = 60
const HELLAND_BLUE_MIN_TEMP = 19
const HELLAND_BLUE_OFFSET_TEMP = 10
const HELLAND_RED_HIGH = { scale: 329.698727446, exponent: -0.1332047592 }
const HELLAND_GREEN_LOW = { scale: 99.4708025861, offset: -161.1195681661 }
const HELLAND_GREEN_HIGH = { scale: 288.1221695283, exponent: -0.0755148492 }
const HELLAND_BLUE_MID = { scale: 138.5177312231, offset: -305.0447927307 }

const RGB_CHANNEL_MIN = 0
const RGB_CHANNEL_MAX = 255
const RGB_HEX_CHANNEL_DIGITS = 2

/**
 * Estimates a star temperature from its color index with Ballesteros' formula.
 */
function estimateTemperatureFromColorIndex(colorIndexBv: number | null): number | null {
  if (colorIndexBv == null || !Number.isFinite(colorIndexBv)) {
    return null
  }

  const bvTerm = BALLESTEROS_BV_COEFFICIENT * colorIndexBv
  const temperature = BALLESTEROS_TEMPERATURE_SCALE_K * (
    1 / (bvTerm + BALLESTEROS_BV_OFFSETS[0])
    + 1 / (bvTerm + BALLESTEROS_BV_OFFSETS[1])
  )

  return Number.isFinite(temperature) && temperature > 0 ? temperature : null
}

/**
 * Estimates a star temperature from its spectral type, interpolating
 * linearly between the hot (subclass 0) and cool (subclass 9) class bounds.
 */
function estimateTemperatureFromSpectralType(spectralType: string | null): number | null {
  const match = spectralType?.trim().match(SPECTRAL_TYPE_PATTERN)
  if (!match) {
    return null
  }

  const range = SPECTRAL_TEMPERATURE_RANGES[match[1]!.toUpperCase()]
  if (!range) {
    return null
  }

  const subclass = match[2]
    ? Math.min(Number.parseFloat(match[2]), SPECTRAL_SUBCLASS_MAX)
    : SPECTRAL_SUBCLASS_DEFAULT
  return range[0] + (range[1] - range[0]) * (subclass / SPECTRAL_SUBCLASS_MAX)
}

/**
 * Estimates a star temperature from its color index (Ballesteros formula),
 * falling back to the spectral class when B-V is missing.
 */
export function estimateStarTemperatureK(colorIndexBv: number | null, spectralType: string | null): number | null {
  return estimateTemperatureFromColorIndex(colorIndexBv)
    ?? estimateTemperatureFromSpectralType(spectralType)
}

/**
 * Derives the radius in solar radii from luminosity and temperature via
 * Stefan-Boltzmann: L = 4 * pi * R^2 * sigma * T^4, so
 * R/Rsun = sqrt(L/Lsun) * (Tsun / T)^2.
 */
export function estimateStarRadiusSolar(
  luminositySolar: number | null,
  temperatureK: number | null,
  sunTemperatureK: number | null
): number | null {
  if (
    luminositySolar == null || luminositySolar <= 0
    || temperatureK == null || temperatureK <= 0
    || sunTemperatureK == null || sunTemperatureK <= 0
  ) {
    return null
  }

  return Math.sqrt(luminositySolar) * (sunTemperatureK / temperatureK) ** 2
}

export function isMainSequence(spectralType: string | null): boolean {
  if (!spectralType) {
    return false
  }

  return MAIN_SEQUENCE_LUMINOSITY_CLASS_PATTERN.test(spectralType.trim())
}

/**
 * Rough mass-luminosity estimate, only for main-sequence stars (spectral class V).
 * Inverts the piecewise relation described above, anchored at the Sun and at
 * 2 solar masses.
 */
export function estimateStarMassSolar(luminositySolar: number | null, spectralType: string | null): number | null {
  if (luminositySolar == null || luminositySolar <= 0 || !isMainSequence(spectralType)) {
    return null
  }

  if (luminositySolar < LOW_MASS_LUMINOSITY_LIMIT_SOLAR) {
    return (luminositySolar / LOW_MASS_LUMINOSITY_COEFFICIENT) ** (1 / LOW_MASS_EXPONENT)
  }

  if (luminositySolar <= HIGH_MASS_ANCHOR_LUMINOSITY_SOLAR) {
    return luminositySolar ** (1 / MID_MASS_EXPONENT)
  }

  return MID_MASS_BOUNDARY_SOLAR
    * (luminositySolar / HIGH_MASS_ANCHOR_LUMINOSITY_SOLAR) ** (1 / HIGH_MASS_EXPONENT)
}

/**
 * Approximates the visible color of a black body as an sRGB hex string from
 * its temperature, using Tanner Helland's approximation. Returns null when
 * the temperature is missing or invalid.
 */
export function starColorHexFromTemperatureK(temperatureK: number | null): string | null {
  if (temperatureK == null || !Number.isFinite(temperatureK) || temperatureK <= 0) {
    return null
  }

  const temp = temperatureK / HELLAND_TEMPERATURE_DIVISOR_K
  const red = temp <= HELLAND_BREAKPOINT_TEMP
    ? RGB_CHANNEL_MAX
    : HELLAND_RED_HIGH.scale * ((temp - HELLAND_RED_GREEN_OFFSET_TEMP) ** HELLAND_RED_HIGH.exponent)
  const green = temp <= HELLAND_BREAKPOINT_TEMP
    ? HELLAND_GREEN_LOW.scale * Math.log(temp) + HELLAND_GREEN_LOW.offset
    : HELLAND_GREEN_HIGH.scale * ((temp - HELLAND_RED_GREEN_OFFSET_TEMP) ** HELLAND_GREEN_HIGH.exponent)
  let blue: number
  if (temp >= HELLAND_BREAKPOINT_TEMP) {
    blue = RGB_CHANNEL_MAX
  } else if (temp <= HELLAND_BLUE_MIN_TEMP) {
    blue = RGB_CHANNEL_MIN
  } else {
    blue = HELLAND_BLUE_MID.scale
      * Math.log(temp - HELLAND_BLUE_OFFSET_TEMP) + HELLAND_BLUE_MID.offset
  }

  const channelHex = (value: number) => Math.round(Math.min(RGB_CHANNEL_MAX, Math.max(RGB_CHANNEL_MIN, value)))
    .toString(16)
    .padStart(RGB_HEX_CHANNEL_DIGITS, '0')

  return `#${channelHex(red)}${channelHex(green)}${channelHex(blue)}`
}

/**
 * Estimates a star's visible color directly from its dataset values
 * (B-V color index and spectral type), returning an sRGB hex string.
 */
export function estimateStarColorHex(colorIndexBv: number | null, spectralType: string | null): string | null {
  return starColorHexFromTemperatureK(estimateStarTemperatureK(colorIndexBv, spectralType))
}
