/**
 * Deterministic pseudo-random value in [0, 1) for a (seed, offset) pair.
 * Canonical GLSL sin-fract hash (Lumina, ~2007). The constants are empirical and only chosen to scatter the values, not derived from a formula.
 */
export function seededRandom(seed: number, offset: number): number {
  const x = Math.sin(seed * 12.9898 + offset * 78.233) * 43758.5453
  return x - Math.floor(x)
}
