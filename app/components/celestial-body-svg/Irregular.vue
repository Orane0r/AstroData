<script setup lang="ts">
import { computed } from 'vue'
import { seededRandom } from '~/utils/seeded-random'

interface Props {
  color: string
  secondaryColor: string
  seed: number
  hasShadow: boolean
}

const props = defineProps<Props>()

type Point = { x: number, y: number }

const IRREGULAR_VERTEX_COUNT = 10
const IRREGULAR_BASE_RADIUS = 42
const IRREGULAR_CORNER_RATIO = 0.22
const IRREGULAR_RADIUS_MIN_SCALE = 0.72
const IRREGULAR_RADIUS_SCALE_RANGE = 0.33

const random = (offset: number) => seededRandom(props.seed, offset)

function formatPoint(point: Point): string {
  return `${point.x.toFixed(1)} ${point.y.toFixed(1)}`
}

function lerpPoint(from: Point, to: Point, ratio: number): Point {
  return {
    x: from.x + (to.x - from.x) * ratio,
    y: from.y + (to.y - from.y) * ratio
  }
}

/**
 * Organic rounded outline for irregular bodies (asteroids and small moons).
 */
const irregularPath = computed(() => {
  const points = Array.from({ length: IRREGULAR_VERTEX_COUNT }, (_, i): Point => {
    const angle = (i / IRREGULAR_VERTEX_COUNT) * Math.PI * 2
    const variance = IRREGULAR_RADIUS_MIN_SCALE + random(i * 15 + 7) * IRREGULAR_RADIUS_SCALE_RANGE
    const radius = IRREGULAR_BASE_RADIUS * variance
    return { x: 50 + Math.cos(angle) * radius, y: 50 + Math.sin(angle) * radius }
  })
  const entry = points.map((point, i) =>
    lerpPoint(point, points[(i + IRREGULAR_VERTEX_COUNT - 1) % IRREGULAR_VERTEX_COUNT]!, IRREGULAR_CORNER_RATIO)
  )
  const exit = points.map((point, i) =>
    lerpPoint(point, points[(i + 1) % IRREGULAR_VERTEX_COUNT]!, IRREGULAR_CORNER_RATIO)
  )
  const segments = points.map((point, i) => {
    const curve = `Q ${formatPoint(point)} ${formatPoint(exit[i]!)}`
    const next = i < IRREGULAR_VERTEX_COUNT - 1 ? ` L ${formatPoint(entry[i + 1]!)}` : ''
    return `${curve}${next}`
  })
  return `M ${formatPoint(entry[0]!)} ${segments.join(' ')} Z`
})
</script>

<template>
  <CelestialBodySvgSilhouette
    :color="props.color"
    :path="irregularPath"
  >
    <CelestialBodySvgCraters
      kind="irregular"
      :color="props.secondaryColor"
      :seed="props.seed"
    />
    <CelestialBodySvgShadow v-if="props.hasShadow" />
  </CelestialBodySvgSilhouette>
</template>
