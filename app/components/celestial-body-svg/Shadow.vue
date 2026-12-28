<script setup lang="ts">
/** Crescent shade strength. */
const SHADOW_OPACITY = 0.25
</script>

<template>
  <!-- Body disc minus an offset circle, reaching the rim -->
  <path
    d="M 5 50 A 45 45 0 1 0 95 50 A 45 45 0 1 0 5 50 Z M 35 45 m -38 0 a 38 38 0 1 0 76 0 a 38 38 0 1 0 -76 0 Z"
    fill="#000000"
    fill-rule="evenodd"
    :opacity="SHADOW_OPACITY"
  />
</template>
