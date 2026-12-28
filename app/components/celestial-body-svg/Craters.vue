<script setup lang="ts">
import { computed } from 'vue'
import { seededRandom } from '~/utils/seeded-random'

type CraterKind = 'terrestrial' | 'irregular'

interface Props {
  kind: CraterKind
  color: string
  seed: number
}

const props = defineProps<Props>()

/** Crater density per body type. */
const TERRESTRIAL_CRATER_COUNT_MIN = 14
const TERRESTRIAL_CRATER_COUNT_RANGE = 9
const IRREGULAR_CRATER_COUNT_MIN = 8
const IRREGULAR_CRATER_COUNT_RANGE = 5
const CRATER_DISC_RADIUS = 41
const CRATER_ANGLE_JITTER = 0.6
const CRATER_DISTANCE_JITTER = 2
const CRATER_RADIUS_MIN = 1.5
const CRATER_RADIUS_EXPONENT = 1.5
const CRATER_RADIUS_SCALE = 6
const CRATER_OPACITY = 0.25
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

const random = (offset: number) => seededRandom(props.seed, offset)

/**
 * Deterministic craters spread over the whole disc, edges included.
 */
const craters = computed(() => {
  const count = props.kind === 'irregular'
    ? IRREGULAR_CRATER_COUNT_MIN + Math.floor(random(1) * IRREGULAR_CRATER_COUNT_RANGE)
    : TERRESTRIAL_CRATER_COUNT_MIN + Math.floor(random(1) * TERRESTRIAL_CRATER_COUNT_RANGE)
  const startAngle = random(2) * Math.PI * 2
  return Array.from({ length: count }, (_, i) => {
    // Golden angle spreads craters over the whole disc, edges included
    const angle = startAngle + i * GOLDEN_ANGLE + (random(i * 5 + 3) - 0.5) * CRATER_ANGLE_JITTER
    const distance = Math.sqrt((i + 0.5) / count) * CRATER_DISC_RADIUS + (random(i * 5 + 4) - 0.5) * CRATER_DISTANCE_JITTER
    return {
      cx: 50 + Math.cos(angle) * distance,
      cy: 50 + Math.sin(angle) * distance,
      r: CRATER_RADIUS_MIN + random(i * 5 + 5) ** CRATER_RADIUS_EXPONENT * CRATER_RADIUS_SCALE
    }
  })
})
</script>

<template>
  <circle
    v-for="(crater, index) in craters"
    :key="index"
    :cx="crater.cx"
    :cy="crater.cy"
    :r="crater.r"
    :fill="color"
    :opacity="CRATER_OPACITY"
  />
</template>
