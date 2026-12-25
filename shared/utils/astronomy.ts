// TODO revoir le code
/**
 * Effective temperature of the Sun in kelvin, used as the reference for
 * Stefan-Boltzmann radius estimates.
 */
const SOLAR_TEMPERATURE_K = 5772

/**
 * Nominal solar radius in kilometers (IAU 2015 Resolution B3).
 */
export const SOLAR_RADIUS_KM = 695700

/**
 * Nominal solar mass in kilograms.
 */
export const SOLAR_MASS_KG = 1.98847e30

const SPECTRAL_TEMPERATURE_RANGES: Record<string, [number, number]> = {
  O: [40000, 30000],
  B: [30000, 10000],
  A: [10000, 7500],
  F: [7500, 6000],
  G: [6000, 5000],
  K: [5000, 3800],
  M: [3800, 2400]
}

/**
 * Estimates a star temperature from its color index (Ballesteros formula),
 * falling back to the spectral class when B-V is missing.
 */
export function estimateStarTemperatureK(colorIndexBv: number | null, spectralType: string | null): number | null {
  if (colorIndexBv != null && Number.isFinite(colorIndexBv)) {
    const temperature = 4600 * (
      1 / (0.92 * colorIndexBv + 1.7)
      + 1 / (0.92 * colorIndexBv + 0.62)
    )

    if (Number.isFinite(temperature) && temperature > 0) {
      return temperature
    }
  }

  const match = spectralType?.trim().match(/^([OBAFGKM])\s*(\d+(?:\.\d+)?)?/i)
  if (!match) {
    return null
  }

  const range = SPECTRAL_TEMPERATURE_RANGES[match[1]!.toUpperCase()]
  if (!range) {
    return null
  }

  const subclass = match[2] ? Math.min(Number.parseFloat(match[2]), 9) : 5
  return range[0] + (range[1] - range[0]) * (subclass / 9)
}

/**
 * Derives the radius in solar radii from luminosity and temperature via
 * Stefan-Boltzmann: R/Rsun = sqrt(L/Lsun) * (Tsun / T)^2.
 */
export function estimateStarRadiusSolar(luminositySolar: number | null, temperatureK: number | null): number | null {
  if (luminositySolar == null || luminositySolar <= 0 || temperatureK == null || temperatureK <= 0) {
    return null
  }

  return Math.sqrt(luminositySolar) * (SOLAR_TEMPERATURE_K / temperatureK) ** 2
}

export function isMainSequence(spectralType: string | null): boolean {
  if (!spectralType) {
    return false
  }

  return /(?:^|[^A-Za-z])V(?=$|[:\s])/.test(spectralType.trim())
}

/**
 * Rough mass-luminosity estimate, only for main-sequence stars (spectral class V).
 * Uses a piecewise relation anchored at the Sun and at 2 solar masses.
 */
export function estimateStarMassSolar(luminositySolar: number | null, spectralType: string | null): number | null {
  if (luminositySolar == null || luminositySolar <= 0 || !isMainSequence(spectralType)) {
    return null
  }

  const lowMassLimit = 0.23 * 0.43 ** 2.3

  if (luminositySolar < lowMassLimit) {
    return (luminositySolar / 0.23) ** (1 / 2.3)
  }

  if (luminositySolar <= 16) {
    return luminositySolar ** 0.25
  }

  return 2 * (luminositySolar / 16) ** (1 / 3.5)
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

  const temp = temperatureK / 100
  let red: number
  let green: number
  let blue: number

  if (temp <= 66) {
    red = 255
    green = 99.4708025861 * Math.log(temp) - 161.1195681661
    blue = temp >= 66
      ? 255
      : temp <= 19
        ? 0
        : 138.5177312231 * Math.log(temp - 10) - 305.0447927307
  } else {
    red = 329.698727446 * ((temp - 60) ** -0.1332047592)
    green = 288.1221695283 * ((temp - 60) ** -0.0755148492)
    blue = 255
  }

  const channelHex = (value: number) => Math.round(Math.min(255, Math.max(0, value)))
    .toString(16)
    .padStart(2, '0')

  return `#${channelHex(red)}${channelHex(green)}${channelHex(blue)}`
}

/**
 * Estimates a star's visible color directly from its dataset values
 * (B-V color index and spectral type), returning an sRGB hex string.
 */
export function estimateStarColorHex(colorIndexBv: number | null, spectralType: string | null): string | null {
  return starColorHexFromTemperatureK(estimateStarTemperatureK(colorIndexBv, spectralType))
}
