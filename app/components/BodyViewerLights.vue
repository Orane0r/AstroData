<script setup lang="ts">
import { Vector3 } from 'three'

import type { DirectionalLight } from 'three'

/**
 * Key and fill lights of the body viewer.
 *
 * Their direction is recomputed every frame in camera space: the key light always
 * comes from the upper-right corner of the canvas and the shadow stays in the
 * lower left, however the camera orbits around the body.
 */
const KEY_DIRECTION = new Vector3(3, 2, 2).normalize()
const FILL_DIRECTION = new Vector3(-3, -1, 2).normalize()

const { camera } = useTresContext()

const keyLight = shallowRef<DirectionalLight | null>(null)
const fillLight = shallowRef<DirectionalLight | null>(null)

/**
 * A directional light points from its position to its target, which stays at the
 * origin (the body): moving it along the direction expressed in camera space is
 * enough to keep the lighting fixed on screen.
 */
function aim(light: DirectionalLight | null, direction: Vector3) {
  light?.position
    .copy(direction)
    .applyQuaternion(camera.activeCamera.value.quaternion)
    .multiplyScalar(10)
}

useLoop().onBeforeRender(() => {
  aim(keyLight.value, KEY_DIRECTION)
  aim(fillLight.value, FILL_DIRECTION)
})
</script>

<template>
  <TresDirectionalLight
    ref="keyLight"
    :intensity="2.8"
  />
  <TresDirectionalLight
    ref="fillLight"
    :intensity="0.05"
  />
</template>
