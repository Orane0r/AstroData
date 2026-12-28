<script setup lang="ts">
interface Props {
  color: string
  secondaryColor: string
  seed: number
  hasShadow: boolean
}

defineProps<Props>()
</script>

<template>
  <CelestialBodySvgSilhouette :color="color">
    <CelestialBodySvgCraters
      kind="terrestrial"
      :color="secondaryColor"
      :seed="seed"
    />
    <CelestialBodySvgShadow v-if="hasShadow" />
  </CelestialBodySvgSilhouette>
</template>
