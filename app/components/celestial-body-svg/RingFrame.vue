<script setup lang="ts">
import { computed } from 'vue'
import type { CelestialBodySvgProps } from '~/utils/celestial-body-svg'
import { seededRandom } from '~/utils/seeded-random'

interface Props {
  rings?: CelestialBodySvgProps['rings']
  seed: number
  color: string
}

const props = defineProps<Props>()

const RING_OUTER_RATIO_MIN = 1.4
const RING_OUTER_RATIO_MAX = 8.3
const RING_WIDTH_RATIO_MIN = 0
const RING_WIDTH_RATIO_MAX = 7.2
const RING_BAND_WIDTH_MIN = 2
const RING_BAND_WIDTH_SCALE = 2.4
const RING_OUTER_RX_BASE = 53
const RING_OUTER_RX_MAX = 79
const RING_OUTER_RY_BASE = 12
const RING_OUTER_RY_JITTER = 3
const RING_OUTER_RY_SLOPE = 0.08
const RING_TILT_DEG = -22
const RING_TRANSFORM = `rotate(${RING_TILT_DEG} 50 50)`
const RING_BACK_OPACITY = 0.7
const RING_FRONT_OPACITY = 0.9

const random = (offset: number) => seededRandom(props.seed, offset)

/**
 * Elliptical ring band split into back and front halves so the body sits between them.
 */
const geometry = computed(() => {
  if (!props.rings) {
    return null
  }

  const outerRatio = Math.min(Math.max(props.rings.outerRatio, RING_OUTER_RATIO_MIN), RING_OUTER_RATIO_MAX)
  const widthRatio = Math.min(Math.max(props.rings.widthRatio, RING_WIDTH_RATIO_MIN), RING_WIDTH_RATIO_MAX)
  const bandWidth = RING_BAND_WIDTH_MIN + widthRatio * RING_BAND_WIDTH_SCALE
  const outerRx = Math.min(RING_OUTER_RX_BASE + outerRatio + bandWidth, RING_OUTER_RX_MAX)
  const innerRx = outerRx - bandWidth
  const outerRy = RING_OUTER_RY_BASE + random(43) * RING_OUTER_RY_JITTER + (outerRx - 50) * RING_OUTER_RY_SLOPE
  const innerRy = outerRy * (innerRx / outerRx)
  const outerR = `${outerRx.toFixed(1)} ${outerRy.toFixed(1)}`
  const innerR = `${innerRx.toFixed(1)} ${innerRy.toFixed(1)}`
  const x0 = (50 - outerRx).toFixed(1)
  const x1 = (50 + outerRx).toFixed(1)
  const ix0 = (50 - innerRx).toFixed(1)
  const ix1 = (50 + innerRx).toFixed(1)
  const half = (outerSweep: 0 | 1, innerSweep: 0 | 1) =>
    `M ${x0} 50 A ${outerR} 0 0 ${outerSweep} ${x1} 50 L ${ix1} 50 A ${innerR} 0 0 ${innerSweep} ${ix0} 50 Z`
  return {
    back: half(1, 0),
    front: half(0, 1)
  }
})
</script>

<template>
  <g
    v-if="geometry"
    :transform="RING_TRANSFORM"
  >
    <path
      :d="geometry.back"
      :fill="color"
      :opacity="RING_BACK_OPACITY"
    />
  </g>
  <slot />
  <g
    v-if="geometry"
    :transform="RING_TRANSFORM"
  >
    <path
      :d="geometry.front"
      :fill="color"
      :opacity="RING_FRONT_OPACITY"
    />
  </g>
</template>
