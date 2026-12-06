<script setup lang="ts">
import { OrbitControls } from '@tresjs/cientos'
import { TresCanvas } from '@tresjs/core'
import { SRGBColorSpace, TextureLoader } from 'three'

import { getBodyTexture } from '~/utils/textures'

import type { Texture } from 'three'
import type { CelestialBodyType } from '~~/shared/types/db'

const props = defineProps<{
  slug: string
  type: CelestialBodyType
}>()

const { t } = useI18n()

const texture = getBodyTexture(props.slug)

/**
 * A star emits its own light: no need to light it, and it must not be shaded.
 */
const isStar = computed(() => props.type === 'Star')

const isArtisticTexture = computed(() => texture?.isArtistic === true)

const map = shallowRef<Texture | null>(null)
const isLoading = ref(true)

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
  const loaded = await loadTexture(texture?.url)

  if (isUnmounted) {
    loaded?.dispose()
    return
  }

  map.value = loaded
  isLoading.value = false
})

onBeforeUnmount(() => {
  isUnmounted = true
  map.value?.dispose()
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
        :position="[0, 0, 3.2]"
      />
      <OrbitControls
        :auto-rotate="true"
        :auto-rotate-speed="0.6"
        :enable-damping="true"
        :damping-factor="0.08"
        :enable-pan="false"
        :min-distance="1.6"
        :max-distance="5.5"
      />

      <TresAmbientLight :intensity="isStar ? 1.6 : 0.4" />
      <template v-if="!isStar">
        <TresDirectionalLight
          :position="[5, 2, 4]"
          :intensity="2.4"
        />
        <TresDirectionalLight
          :position="[-4, -1, -3]"
          :intensity="0.5"
        />
      </template>

      <TresMesh>
        <TresSphereGeometry :args="[1, 96, 96]" />
        <TresMeshBasicMaterial
          v-if="isStar"
          :map="map"
        />
        <TresMeshPhongMaterial
          v-else
          :map="map"
          :shininess="6"
          specular="#1a1a1a"
        />
      </TresMesh>
    </TresCanvas>

    <div
      v-else-if="isLoading"
      class="absolute inset-0 grid place-items-center"
    >
      <UIcon
        name="i-solar-refresh-bold"
        class="size-8 animate-spin text-muted"
      />
    </div>

    <div
      v-else
      class="absolute inset-0 grid place-content-center justify-items-center gap-2 p-4 text-center"
    >
      <UIcon
        name="i-solar-planet-2-outline"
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
