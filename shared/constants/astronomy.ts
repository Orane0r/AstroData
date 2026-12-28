/**
 * @fileoverview Mathematical constants for astronomical calculations.
 */

/**
 * Approximate effective temperature boundaries in Kelvin for each spectral
 * class, from hottest (subclass 0) to coolest (subclass 9). Rounded
 * conventional values, not from a single precise publication.
 */
export const SPECTRAL_TEMPERATURE_RANGES: Record<string, [number, number]> = {
  O: [40000, 30000],
  B: [30000, 10000],
  A: [10000, 7500],
  F: [7500, 6000],
  G: [6000, 5000],
  K: [5000, 3800],
  M: [3800, 2400]
}

/**
 * Subclass used when a spectral type has no numeric subclass (e.g. "G").
 */
export const SPECTRAL_SUBCLASS_DEFAULT = 5

/**
 * Highest valid spectral subclass; subclasses run from 0 to 9.
 */
export const SPECTRAL_SUBCLASS_MAX = 9
