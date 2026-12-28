<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  color: string
}

const props = defineProps<Props>()

const SUN_RAY_COUNT = 32
const SUN_RAY_SAMPLES_PER_RAY = 16
const SUN_RAY_BASE_RADIUS = 46
const SUN_RAY_LENGTH = 1.25
const SUN_RAY_SHARPNESS = 2.2

/**
 * Pointed sun rays silhouette for stars.
 */
const sunRaysPath = computed(() => {
  const samples = SUN_RAY_COUNT * SUN_RAY_SAMPLES_PER_RAY
  const valleyAngle = -Math.PI / 2 - Math.PI / SUN_RAY_COUNT
  const points = Array.from({ length: samples }, (_, i) => {
    const angle = (i / samples) * Math.PI * 2
    const phase = ((((angle - valleyAngle) * SUN_RAY_COUNT) / (Math.PI * 2)) % 1 + 1) % 1
    const s = phase <= 0.5 ? phase * 2 : (1 - phase) * 2
    const radius = SUN_RAY_BASE_RADIUS + SUN_RAY_LENGTH * s ** SUN_RAY_SHARPNESS
    return `${(50 + Math.cos(angle) * radius).toFixed(1)} ${(50 + Math.sin(angle) * radius).toFixed(1)}`
  })
  const segments = points.slice(1).map(point => `L ${point}`).join(' ')
  return `M ${points[0]} ${segments} Z`
})
</script>

<template>
  <path
    :d="sunRaysPath"
    :fill="props.color"
  />
  <CelestialBodySvgSilhouette :color="props.color" />
</template>
