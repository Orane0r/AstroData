<script setup lang="ts">
import { useId } from 'vue'

interface Props {
  color: string
  path?: string
}

defineProps<Props>()

/**
 * Unique per instance to avoid <clipPath> id collisions, stable across SSR/client.
 */
const uid = useId()
</script>

<template>
  <defs>
    <clipPath :id="`${uid}-clip`">
      <path
        v-if="path"
        :d="path"
      />
      <circle
        v-else
        cx="50"
        cy="50"
        r="45"
      />
    </clipPath>
  </defs>
  <g :clip-path="`url(#${uid}-clip)`">
    <path
      v-if="path"
      :d="path"
      :fill="color"
    />
    <circle
      v-else
      cx="50"
      cy="50"
      r="45"
      :fill="color"
    />
    <slot />
  </g>
</template>
