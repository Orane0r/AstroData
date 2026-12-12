<script setup lang="ts">
import { DoubleSide, MathUtils } from 'three'

import { createRingGeometry } from '~/utils/ring-geometry'
import { displayTilt, rotationAngularSpeed } from '~~/shared/utils/rotation'

import type { Mesh, Texture } from 'three'
import { useLoop } from '@tresjs/core'

/**
 * The textured sphere of the body viewer.
 *
 * Lives inside `<TresCanvas>` because it needs the Tres context (`useLoop`), and
 * owns the two motions of the body: its axial tilt and its spin.
 */
const props = defineProps<{
  map: Texture
  isStar: boolean
  rotationPeriod?: number | null
  axialTilt?: number | null
  rings?: {
    map: Texture
    inner: number
    outer: number
  }
}>()

/**
 * Tilts the whole group, so the mesh below spins around its local Y axis, which
 * is the tilted pole rather than the vertical of the screen.
 */
const tiltRadians = computed(() => MathUtils.degToRad(displayTilt(props.axialTilt)))

const angularSpeed = computed(() => rotationAngularSpeed(props.rotationPeriod))

const mesh = shallowRef<Mesh | null>(null)

const ringGeometry = computed(() => props.rings
  ? createRingGeometry(props.rings.inner, props.rings.outer)
  : null)

watch(ringGeometry, (_, previous) => previous?.dispose())

/**
 * Reads the two motions of the body; the e2e test's only window into the scene.
 */
type SphereSnapshot = {
  /**
   * Spin around the (tilted) pole, in radians.
   */
  y: number
  /**
   * Axial tilt applied to the parent group, in radians.
   */
  tiltZ: number
  /**
   * `performance.now()`, in milliseconds.
   */
  t: number
  /**
   * Inner ring radius in body radii, null when the body has no textured ring.
   */
  ringInner: number | null
  /**
   * Outer ring radius in body radii.
   */
  ringOuter: number | null
}

/**
 * Production builds carry no Vue component back-reference (`__vueParentComponent`
 * is dev-only, `app._instance` too), so the e2e test cannot reach the mesh through
 * the component tree. Publish a read-only snapshot instead: numbers only, never
 * the mesh or the scene.
 */
function snapshot(): SphereSnapshot | null {
  const current = mesh.value
  if (!current) {
    return null
  }
  return {
    y: current.rotation.y,
    tiltZ: current.parent?.rotation.z ?? 0,
    t: performance.now(),
    ringInner: props.rings?.inner ?? null,
    ringOuter: props.rings?.outer ?? null
  }
}

onMounted(() => {
  (window as unknown as { __astroDataSphere?: () => SphereSnapshot | null }).__astroDataSphere = snapshot
})

onBeforeUnmount(() => {
  ringGeometry.value?.dispose()
  delete (window as unknown as { __astroDataSphere?: () => SphereSnapshot | null }).__astroDataSphere
})

/**
 * Spins from the render loop delta (seconds), not from `OrbitControls.autoRotate`:
 * the period on screen stays exact whatever the frame rate.
 */
useLoop().onBeforeRender(({ delta }) => {
  if (mesh.value) {
    mesh.value.rotation.y += angularSpeed.value * delta
  }
})
</script>

<template>
  <TresGroup :rotation="[0, 0, tiltRadians]">
    <TresMesh ref="mesh">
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
    <TresMesh
      v-if="rings && ringGeometry"
      :rotation="[-Math.PI / 2, 0, 0]"
    >
      <primitive
        :object="ringGeometry"
        attach="geometry"
      />
      <TresMeshBasicMaterial
        :map="rings.map"
        :side="DoubleSide"
        transparent
        :depth-write="false"
      />
    </TresMesh>
  </TresGroup>
</template>
