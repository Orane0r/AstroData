import { describe, expect, it } from 'vitest'
import { getCelestialBodySvgProps } from '../../app/utils/celestial-body-svg'

type BodyType = 'Planet' | 'Moon' | 'Star' | 'Asteroid' | 'Comet' | 'Dwarf planet'

function body(
  slug: string,
  type: BodyType,
  meanRadiusKm: number,
  rings?: { innerRadiusKm: number, outerRadiusKm: number }[]
) {
  return rings ? { slug, type, meanRadiusKm, rings } : { slug, type, meanRadiusKm }
}

describe('getCelestialBodySvgProps', () => {
  it('maps stars, gas giants and rocky planets to their type and palette', () => {
    expect(getCelestialBodySvgProps(body('sun', 'Star', 695508))).toMatchObject({
      type: 'star',
      color: '#f59e0b',
      secondaryColor: '#f97316'
    })
    expect(getCelestialBodySvgProps(body('jupiter', 'Planet', 69911))).toMatchObject({
      type: 'gas',
      color: '#d9a066',
      secondaryColor: '#8b5e3c'
    })
    expect(getCelestialBodySvgProps(body('earth', 'Planet', 6371))).toMatchObject({
      type: 'terrestrial',
      color: '#3b82f6',
      secondaryColor: '#16a34a'
    })
  })

  it('uses the slate fallback palette for unmapped slugs', () => {
    expect(getCelestialBodySvgProps(body('ceres', 'Asteroid', 476))).toMatchObject({
      type: 'irregular',
      color: '#94a3b8',
      secondaryColor: '#0f172a'
    })
  })

  it('treats asteroids, comets and small moons as irregular, regular moons as terrestrial', () => {
    expect(getCelestialBodySvgProps(body('toutatis', 'Asteroid', 0)).type).toBe('irregular')
    expect(getCelestialBodySvgProps(body('halley', 'Comet', 15)).type).toBe('irregular')
    expect(getCelestialBodySvgProps(body('phobos', 'Moon', 11.1)).type).toBe('irregular')
    expect(getCelestialBodySvgProps(body('mimas', 'Moon', 300)).type).toBe('terrestrial')
    expect(getCelestialBodySvgProps(body('moon', 'Moon', 1737)).type).toBe('terrestrial')
  })

  it('treats any non-star body with a missing size as irregular', () => {
    expect(getCelestialBodySvgProps(body('neowise', 'Comet', 0)).type).toBe('irregular')
    expect(getCelestialBodySvgProps(body('haumea', 'Dwarf planet', 0)).type).toBe('irregular')
    expect(getCelestialBodySvgProps(body('unknown-world', 'Planet', 0)).type).toBe('irregular')
    expect(getCelestialBodySvgProps(body('sun', 'Star', 0)).type).toBe('star')
  })

  it('treats unknown large planets as gas giants for future exoplanets', () => {
    expect(getCelestialBodySvgProps(body('exoplanet', 'Planet', 69911)).type).toBe('gas')
    expect(getCelestialBodySvgProps(body('exoplanet', 'Planet', 6371)).type).toBe('terrestrial')
  })

  it('derives the seed from the slug only, so reloads keep the same appearance', () => {
    const first = getCelestialBodySvgProps(body('hyperion', 'Moon', 266))
    const second = getCelestialBodySvgProps(body('hyperion', 'Moon', 266))
    const sameSlugOtherType = getCelestialBodySvgProps(body('hyperion', 'Asteroid', 100))
    const otherSlug = getCelestialBodySvgProps(body('phobos', 'Moon', 11.1))

    expect(first.seed).toBe(second.seed)
    expect(first.seed).toBe(sameSlugOtherType.seed)
    expect(first.seed).not.toBe(otherSlug.seed)
  })

  it('derives ring ratios from the planet_rings min/max radii', () => {
    const props = getCelestialBodySvgProps(body('saturn', 'Planet', 58232, [
      { innerRadiusKm: 66900, outerRadiusKm: 74510 },
      { innerRadiusKm: 91975, outerRadiusKm: 480000 }
    ]))

    expect(props.hasRings).toBe(true)
    expect(props.ringOuterRatio).toBeCloseTo(480000 / 58232)
    expect(props.ringWidthRatio).toBeCloseTo((480000 - 66900) / 58232)
  })

  it('gives a deterministic pseudo-random set of rings to a ringless gas giant', () => {
    const candidates = Array.from({ length: 40 }, (_, index) => {
      const slug = `exo-gas-${index}`
      return { slug, props: getCelestialBodySvgProps(body(slug, 'Planet', 60000)) }
    })

    expect(new Set(candidates.map(({ props }) => props.hasRings))).toEqual(new Set([true, false]))

    for (const { slug, props } of candidates.filter(({ props }) => props.hasRings)) {
      const repeated = getCelestialBodySvgProps(body(slug, 'Planet', 60000))

      expect(repeated.hasRings).toBe(true)
      expect(repeated.ringOuterRatio).toBe(props.ringOuterRatio)
      expect(repeated.ringWidthRatio).toBe(props.ringWidthRatio)
      expect(props.ringOuterRatio).toBeGreaterThanOrEqual(1.8)
      expect(props.ringOuterRatio).toBeLessThanOrEqual(7.8)
      expect(props.ringWidthRatio).toBeGreaterThanOrEqual(0.3)
      expect(props.ringWidthRatio).toBeLessThanOrEqual(2.5)
    }
  })

  it('falls back to fixed ring ratios when the ringed body radius is unknown', () => {
    const props = getCelestialBodySvgProps(body('unknown-world', 'Planet', 0, [
      { innerRadiusKm: 40, outerRadiusKm: 80 }
    ]))

    expect(props.hasRings).toBe(true)
    expect(props.ringOuterRatio).toBe(3)
    expect(props.ringWidthRatio).toBe(0.8)
  })

  it('leaves terrestrial planets without ring data ringless', () => {
    expect(getCelestialBodySvgProps(body('mars', 'Planet', 3390, [])).hasRings).toBe(false)
    expect(getCelestialBodySvgProps(body('mars', 'Planet', 3390)).hasRings).toBe(false)
  })
})
