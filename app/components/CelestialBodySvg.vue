<script setup lang="ts">
import { computed } from 'vue'
import type { CelestialBodySvgProps } from '~/utils/celestial-body-svg'

/** Blur radius in px at luminosity 1. */
const STAR_GLOW_BLUR_SCALE = 15

interface Props extends CelestialBodySvgProps {
  luminosity?: number
  ringColor?: string
  hasShadow?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  color: '#94a3b8',
  secondaryColor: '#0f172a',
  seed: 1,
  luminosity: 0.8,
  ringColor: '#cbd5e1',
  hasShadow: true
})

/**
 * Rings only surround round non-star bodies; irregular bodies never draw rings.
 */
const framedRings = computed(() => (
  props.type === 'star' || props.type === 'irregular' ? undefined : props.rings
))

/**
 * Soft outer glow for stars, based on luminosity.
 */
const starGlowStyle = computed(() => {
  if (props.type !== 'star') {
    return {}
  }
  const blur = Math.round(props.luminosity * STAR_GLOW_BLUR_SCALE)
  return {
    filter: `drop-shadow(0 0 ${blur}px ${props.color})`
  }
})
</script>

<template>
  <div class="relative inline-flex aspect-square w-full items-center justify-center select-none">
    <svg
      viewBox="-30 -30 160 160"
      class="size-full overflow-visible"
      :style="starGlowStyle"
      aria-hidden="true"
    >
      <CelestialBodySvgRingFrame
        :rings="framedRings"
        :seed="seed"
        :color="ringColor"
      >
        <CelestialBodySvgStar
          v-if="type === 'star'"
          :color="color"
        />
        <CelestialBodySvgGas
          v-else-if="type === 'gas'"
          :color="color"
          :secondary-color="secondaryColor"
          :seed="seed"
          :has-shadow="hasShadow"
        />
        <CelestialBodySvgTerrestrial
          v-else-if="type === 'terrestrial'"
          :color="color"
          :secondary-color="secondaryColor"
          :seed="seed"
          :has-shadow="hasShadow"
        />
        <CelestialBodySvgIrregular
          v-else
          :color="color"
          :secondary-color="secondaryColor"
          :seed="seed"
          :has-shadow="hasShadow"
        />
      </CelestialBodySvgRingFrame>
    </svg>
  </div>
</template>
