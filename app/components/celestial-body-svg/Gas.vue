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

const BAND_COUNT_MIN = 4
const BAND_COUNT_RANGE = 4
const BAND_HEIGHT_MIN = 0.4
const BAND_HEIGHT_RANGE = 0.5
const BAND_OPACITY_MIN = 0.15
const BAND_OPACITY_RANGE = 0.25
const BAND_AMPLITUDE_MIN = 0.6
const BAND_AMPLITUDE_RANGE = 1.2
const BAND_CYCLES_MIN = 1.5
const BAND_CYCLES_RANGE = 1.5
const BAND_SAMPLE_STEP = 5
const BAND_SAMPLE_COUNT = 21
const BAND_SAMPLE_XS = Array.from({ length: BAND_SAMPLE_COUNT }, (_, step) => step * BAND_SAMPLE_STEP)

const random = (offset: number) => seededRandom(props.seed, offset)

/**
 * Wavy atmospheric bands for gas giants.
 */
const bands = computed(() => {
  const count = BAND_COUNT_MIN + Math.floor(random(5) * BAND_COUNT_RANGE)
  return Array.from({ length: count }, (_, i) => {
    const y = (100 / count) * i
    const height = (100 / count) * (BAND_HEIGHT_MIN + random(i * 20) * BAND_HEIGHT_RANGE)
    const opacity = BAND_OPACITY_MIN + random(i * 30) * BAND_OPACITY_RANGE
    const amplitude = BAND_AMPLITUDE_MIN + random(i * 7 + 11) * BAND_AMPLITUDE_RANGE
    const cycles = BAND_CYCLES_MIN + random(i * 9 + 13) * BAND_CYCLES_RANGE
    const phase = random(i * 11 + 17) * Math.PI * 2
    const wave = (x: number) => Math.sin((x / 100) * Math.PI * 2 * cycles + phase) * amplitude
    const top = BAND_SAMPLE_XS.map((x, step) => `${step === 0 ? 'M' : 'L'} ${x} ${(y + wave(x)).toFixed(2)}`).join(' ')
    const bottom = [...BAND_SAMPLE_XS].reverse().map(x => `L ${x} ${(y + height + wave(x)).toFixed(2)}`).join(' ')
    return {
      d: `${top} ${bottom} Z`,
      opacity
    }
  })
})
</script>

<template>
  <CelestialBodySvgSilhouette :color="props.color">
    <path
      v-for="(band, index) in bands"
      :key="index"
      :d="band.d"
      :fill="props.secondaryColor"
      :style="{ opacity: band.opacity }"
    />
    <CelestialBodySvgShadow v-if="props.hasShadow" />
  </CelestialBodySvgSilhouette>
</template>
