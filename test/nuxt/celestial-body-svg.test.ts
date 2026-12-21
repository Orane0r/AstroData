import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import CelestialBodySvg from '../../app/components/CelestialBodySvg.vue'

type SvgNode = {
  attributes: (name: string) => string | undefined
}

type SvgWrapper = {
  findAll: (selector: string) => SvgNode[]
}

function pathsByFill(wrapper: SvgWrapper, fill: string) {
  return wrapper.findAll('path').filter(path => path.attributes('fill') === fill)
}

function visualSignature(wrapper: SvgWrapper) {
  return wrapper.findAll('path, circle').map(node => [
    node.attributes('d') ?? '',
    node.attributes('cx') ?? '',
    node.attributes('cy') ?? '',
    node.attributes('r') ?? ''
  ].join('|')).join(';')
}

function mountIrregular(seed: number) {
  return mountSuspended(CelestialBodySvg, {
    props: {
      type: 'irregular',
      color: '#94a3b8',
      secondaryColor: '#0f172a',
      seed,
      hasRings: true
    }
  })
}

describe('CelestialBodySvg', () => {
  it('draws a star as a single outlined-free silhouette with no inner circle', async () => {
    const wrapper = await mountSuspended(CelestialBodySvg, {
      props: {
        type: 'star',
        color: '#f59e0b',
        secondaryColor: '#f97316',
        seed: 1
      }
    })

    // Only the clipPath circle and the body circle remain.
    expect(wrapper.findAll('svg circle')).toHaveLength(2)
    expect(wrapper.findAll('svg [stroke]')).toHaveLength(0)

    const rays = pathsByFill(wrapper, '#f59e0b')
    expect(rays).toHaveLength(1)
    expect(rays[0]!.attributes('stroke')).toBeUndefined()
    expect(rays[0]!.attributes('d')).toMatch(/^M .+ Z$/)
  })

  it('clips irregular bodies to a rounded organic path and spreads craters around the disc', async () => {
    const wrapper = await mountIrregular(7)

    const clipShape = wrapper.get('clipPath path')
    expect(clipShape.attributes('d')).toContain('Q')
    expect(wrapper.find('clipPath circle').exists()).toBe(false)

    const craters = wrapper.findAll('svg circle').filter(circle => circle.attributes('fill') === '#0f172a')
    expect(craters.length).toBeGreaterThanOrEqual(8)
    expect(craters.length).toBeLessThanOrEqual(12)

    const xs = craters.map(circle => Number(circle.attributes('cx')))
    const ys = craters.map(circle => Number(circle.attributes('cy')))
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(30)
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(30)

    // Irregular bodies never draw rings, even if the prop is passed.
    expect(pathsByFill(wrapper, '#cbd5e1')).toHaveLength(0)
  })

  it('keeps the same irregular appearance for the same seed and changes it with the seed', async () => {
    const first = await mountIrregular(9)
    const second = await mountIrregular(9)
    const other = await mountIrregular(10)

    expect(visualSignature(first)).toBe(visualSignature(second))
    expect(visualSignature(first)).not.toBe(visualSignature(other))
  })

  it('draws wavy gas bands and sizes rings from the given ratios', async () => {
    const big = await mountSuspended(CelestialBodySvg, {
      props: {
        type: 'gas',
        color: '#d9a066',
        secondaryColor: '#8b5e3c',
        seed: 1,
        hasRings: true,
        ringColor: '#cbd5e1',
        ringOuterRatio: 8.3,
        ringWidthRatio: 7.2
      }
    })

    const bands = pathsByFill(big, '#8b5e3c')
    expect(bands.length).toBeGreaterThanOrEqual(4)
    expect(bands[0]!.attributes('d')).toMatch(/^M .+ L .+ Z$/)

    const rings = pathsByFill(big, '#cbd5e1')
    expect(rings).toHaveLength(2)
    const bigGeometry = /A ([\d.]+) ([\d.]+).* A ([\d.]+) ([\d.]+)/.exec(rings[0]!.attributes('d')!)
    expect(bigGeometry).not.toBeNull()
    const bigOuterRx = Number(bigGeometry![1])
    const bigInnerRx = Number(bigGeometry![3])
    expect(bigOuterRx).toBeCloseTo(79, 1)
    expect(bigInnerRx).toBeGreaterThan(45)

    const small = await mountSuspended(CelestialBodySvg, {
      props: {
        type: 'gas',
        color: '#d9a066',
        secondaryColor: '#8b5e3c',
        seed: 1,
        hasRings: true,
        ringColor: '#cbd5e1',
        ringOuterRatio: 2,
        ringWidthRatio: 0.5
      }
    })

    const smallRings = pathsByFill(small, '#cbd5e1')
    const smallGeometry = /A ([\d.]+) ([\d.]+).* A ([\d.]+) ([\d.]+)/.exec(smallRings[0]!.attributes('d')!)
    expect(Number(smallGeometry![1])).toBeLessThan(bigOuterRx)
    expect(Number(smallGeometry![3])).toBeLessThan(bigInnerRx)
  })
})
