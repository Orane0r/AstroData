<script setup lang="ts">
import { OrbitControls } from '@tresjs/cientos'
import { TresCanvas } from '@tresjs/core'
import { MathUtils, SRGBColorSpace, TextureLoader } from 'three'

import { getBodyTexture, getRingTexture } from '~/utils/textures'
import { ringGeometryRadii } from '~~/shared/utils/rings'

import type { Texture } from 'three'
import type { CelestialBodyType, PlanetRing } from '~~/shared/types/db'
import { ACTION_ICONS, STATE_ICONS } from '~/constants/icons'

const props = defineProps<{
  slug: string
  type: CelestialBodyType
  meanRadius: number
  rings?: PlanetRing[]
  rotationPeriod?: number
  axialTilt?: number | null
}>()

const { t } = useI18n()

const texture = getBodyTexture(props.slug)
const ringTexture = getRingTexture(props.slug)

/**
 * A star emits its own light: no need to light it, and it must not be shaded.
 */
const isStar = computed(() => props.type === 'Star')

const isArtisticTexture = computed(() => texture?.isArtistic === true)

const map = shallowRef<Texture | null>(null)
const ringMap = shallowRef<Texture | null>(null)
const isLoading = ref(true)

/**
 * Rings are sized from the seeded radii of the rings the strip covers.
 */
const ringRadii = computed(() => {
  if (!ringTexture || !props.meanRadius) {
    return null
  }
  return ringGeometryRadii(props.rings ?? [], ringTexture.covers, props.meanRadius)
})

/**
 * The body fits the square canvas, and the rings must fit too: the camera backs
 * off with the outer radius instead of a fixed distance.
 */
const cameraPosition = computed<[number, number, number]>(() => {
  const outer = ringRadii.value?.outer
  if (!outer) {
    return [0, 0, 3.2]
  }
  const distance = outer * 1.08 / Math.tan(MathUtils.degToRad(45 / 2))
  return [0, distance * 0.42, distance * 0.91]
})

let isUnmounted = false

async function loadTexture(url: string | undefined) {
  if (!url) {
    return null
  }

  try {
    const texture = await new TextureLoader().loadAsync(url)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 4
    return texture
  } catch {
    return null
  }
}

onMounted(async () => {
  const [loaded, loadedRing] = await Promise.all([
    loadTexture(texture?.url),
    loadTexture(ringRadii.value ? ringTexture?.url : undefined)
  ])

  if (isUnmounted) {
    loaded?.dispose()
    loadedRing?.dispose()
    return
  }

  map.value = loaded
  ringMap.value = loadedRing
  isLoading.value = false
})

onBeforeUnmount(() => {
  isUnmounted = true
  map.value?.dispose()
  ringMap.value?.dispose()
})
</script>

<template>
  <div
    class="group relative w-full aspect-square overflow-hidden rounded-xl"
    role="img"
    :aria-label="t('body_sheet.interactive_view')"
  >
    <TresCanvas
      v-if="map"
      alpha
      :antialias="true"
      :dpr="[1, 2]"
      class="size-full"
    >
      <TresPerspectiveCamera
        :args="[45, 1, 0.1, 100]"
        :position="cameraPosition"
      />
      <OrbitControls
        :enable-damping="true"
        :damping-factor="0.08"
        :enable-pan="false"
        :enable-zoom="false"
      />

      <TresAmbientLight :intensity="isStar ? 1.6 : 0.08" />
      <ViewerBodyLights v-if="!isStar" />

      <ViewerBodySphere
        :map="map"
        :is-star="isStar"
        :rotation-period="rotationPeriod"
        :axial-tilt="axialTilt"
        :rings="ringRadii && ringMap ? { map: ringMap, inner: ringRadii.inner, outer: ringRadii.outer } : undefined"
      />
    </TresCanvas>

    <div
      v-else-if="isLoading"
      class="absolute inset-0 grid place-items-center"
    >
      <UIcon
        :name="ACTION_ICONS.refresh"
        class="size-8 animate-spin text-muted"
      />
    </div>

    <div
      v-else
      class="absolute inset-0 grid place-content-center justify-items-center gap-2 p-4 text-center"
    >
      <UIcon
        :name="STATE_ICONS.error"
        class="size-8 text-dimmed"
      />
      <p class="text-sm text-muted">
        {{ t('body_sheet.texture_unavailable') }}
      </p>
    </div>

    <span
      v-if="map && isArtisticTexture"
      class="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 to-transparent p-2 text-left text-xs font-medium text-white opacity-0 transition group-hover:opacity-100"
    >
      {{ t('body_sheet.artistic_view') }}
    </span>
  </div>
</template>
