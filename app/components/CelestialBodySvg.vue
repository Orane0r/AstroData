<script setup lang="ts">
import { computed, useId } from 'vue'

// TODO revoir le code et nettoyer si possible
interface Props {
  type: 'star' | 'terrestrial' | 'gas' | 'irregular'
  color?: string
  secondaryColor?: string
  seed?: number
  luminosity?: number
  hasRings?: boolean
  ringColor?: string
  hasShadow?: boolean
  ringOuterRatio?: number
  ringWidthRatio?: number
}

const props = withDefaults(defineProps<Props>(), {
  color: '#94a3b8',
  secondaryColor: '#0f172a',
  seed: 1,
  luminosity: 0.8,
  hasRings: false,
  ringColor: '#cbd5e1',
  hasShadow: true
})

/**
 * Unique per instance to avoid <clipPath> id collisions, stable across SSR/client.
 */
const uid = useId()

/**
 * Simple pseudo-random generator seeded so a body keeps the same appearance.
 */
const seededRandom = (offset: number) => {
  const x = Math.sin(props.seed * 12.9898 + offset * 78.233) * 43758.5453
  return x - Math.floor(x)
}

/**
 * Organic rounded outline for irregular bodies (asteroids and small moons).
 */
const irregularPath = computed(() => {
  if (props.type !== 'irregular') {
    return ''
  }
  const vertices = 10
  const baseRadius = 42
  const cornerRatio = 0.22
  const points = Array.from({ length: vertices }, (_, i) => {
    const angle = (i / vertices) * Math.PI * 2
    const variance = 0.72 + seededRandom(i * 15 + 7) * 0.33
    const radius = baseRadius * variance
    return { x: 50 + Math.cos(angle) * radius, y: 50 + Math.sin(angle) * radius }
  })
  const lerp = (from: { x: number, y: number }, to: { x: number, y: number }) => ({
    x: from.x + (to.x - from.x) * cornerRatio,
    y: from.y + (to.y - from.y) * cornerRatio
  })
  const entry = points.map((point, i) => lerp(point, points[(i + vertices - 1) % vertices]!))
  const exit = points.map((point, i) => lerp(point, points[(i + 1) % vertices]!))
  const format = (point: { x: number, y: number }) => `${point.x.toFixed(1)} ${point.y.toFixed(1)}`
  const segments = points.map((point, i) => {
    const curve = `Q ${format(point)} ${format(exit[i]!)}`
    const next = i < vertices - 1 ? ` L ${format(entry[i + 1]!)}` : ''
    return `${curve}${next}`
  })
  return `M ${format(entry[0]!)} ${segments.join(' ')} Z`
})

/**
 * Deterministic craters spread over the whole disc, edges included.
 */
const craters = computed(() => {
  if (props.type !== 'terrestrial' && props.type !== 'irregular') {
    return []
  }
  const count = props.type === 'irregular'
    ? Math.floor(seededRandom(1) * 5) + 8
    : Math.floor(seededRandom(1) * 9) + 14
  const startAngle = seededRandom(2) * Math.PI * 2
  const goldenAngle = Math.PI * (3 - Math.sqrt(5))
  return Array.from({ length: count }, (_, i) => {
    // Golden angle spreads craters over the whole disc, edges included
    const angle = startAngle + i * goldenAngle + (seededRandom(i * 5 + 3) - 0.5) * 0.6
    const distance = Math.sqrt((i + 0.5) / count) * 41 + (seededRandom(i * 5 + 4) - 0.5) * 2
    return {
      cx: 50 + Math.cos(angle) * distance,
      cy: 50 + Math.sin(angle) * distance,
      r: 1.5 + seededRandom(i * 5 + 5) ** 1.5 * 6
    }
  })
})

/**
 * Wavy atmospheric bands for gas giants.
 */
const bands = computed(() => {
  if (props.type !== 'gas') {
    return []
  }
  const count = Math.floor(seededRandom(5) * 4) + 4
  return Array.from({ length: count }, (_, i) => {
    const y = (100 / count) * i
    const height = (100 / count) * (0.4 + seededRandom(i * 20) * 0.5)
    const opacity = 0.15 + seededRandom(i * 30) * 0.25
    const amplitude = 0.6 + seededRandom(i * 7 + 11) * 1.2
    const cycles = 1.5 + seededRandom(i * 9 + 13) * 1.5
    const phase = seededRandom(i * 11 + 17) * Math.PI * 2
    function wave(x: number) {
      return Math.sin((x / 100) * Math.PI * 2 * cycles + phase) * amplitude
    }
    const xs = Array.from({ length: 21 }, (_, step) => step * 5)
    const top = xs.map((x, step) => `${step === 0 ? 'M' : 'L'} ${x} ${(y + wave(x)).toFixed(2)}`).join(' ')
    const bottom = [...xs].reverse().map(x => `L ${x} ${(y + height + wave(x)).toFixed(2)}`).join(' ')
    return {
      d: `${top} ${bottom} Z`,
      opacity
    }
  })
})

/**
 * Elliptical ring band split into back and front halves so the body sits between them.
 */
const rings = computed(() => {
  const outerRatio = Math.min(Math.max(props.ringOuterRatio ?? 1.8 + seededRandom(41) * 2.4, 1.4), 8.3)
  const widthRatio = Math.min(Math.max(props.ringWidthRatio ?? 0.4 + seededRandom(42) * 1.2, 0), 7.2)
  const bandWidth = 2 + widthRatio * 2.4
  const outerRx = Math.min(53 + outerRatio + bandWidth, 79)
  const innerRx = outerRx - bandWidth
  const outerRy = 12 + seededRandom(43) * 3 + (outerRx - 50) * 0.08
  const innerRy = outerRy * (innerRx / outerRx)
  const outerR = `${outerRx.toFixed(1)} ${outerRy.toFixed(1)}`
  const innerR = `${innerRx.toFixed(1)} ${innerRy.toFixed(1)}`
  const x0 = (50 - outerRx).toFixed(1)
  const x1 = (50 + outerRx).toFixed(1)
  const ix0 = (50 - innerRx).toFixed(1)
  const ix1 = (50 + innerRx).toFixed(1)
  return {
    back: `M ${x0} 50 A ${outerR} 0 0 1 ${x1} 50 L ${ix1} 50 A ${innerR} 0 0 0 ${ix0} 50 Z`,
    front: `M ${x0} 50 A ${outerR} 0 0 0 ${x1} 50 L ${ix1} 50 A ${innerR} 0 0 1 ${ix0} 50 Z`
  }
})

/**
 * Pointed sun rays silhouette for stars.
 */
const sunRaysPath = computed(() => {
  if (props.type !== 'star') {
    return ''
  }
  const rayCount = 32
  const samples = rayCount * 16
  const valleyAngle = -Math.PI / 2 - Math.PI / rayCount
  const points = Array.from({ length: samples }, (_, i) => {
    const angle = (i / samples) * Math.PI * 2
    const phase = ((((angle - valleyAngle) * rayCount) / (Math.PI * 2)) % 1 + 1) % 1
    const s = phase <= 0.5 ? phase * 2 : (1 - phase) * 2
    const radius = 46 + 1.25 * s ** 2.2
    return `${(50 + Math.cos(angle) * radius).toFixed(1)} ${(50 + Math.sin(angle) * radius).toFixed(1)}`
  })
  return `M ${points[0]} ${points.slice(1).map(point => `L ${point}`).join(' ')} Z`
})

/**
 * Soft outer glow for stars, based on luminosity.
 */
const starGlowStyle = computed(() => {
  if (props.type !== 'star') {
    return {}
  }
  const blur = Math.round(props.luminosity * 20)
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
    >
      <!-- 1. CLIP PATH: circle for round bodies, irregular outline otherwise -->
      <defs>
        <clipPath :id="`${uid}-clip`">
          <path
            v-if="type === 'irregular'"
            :d="irregularPath"
          />
          <circle
            v-else
            cx="50"
            cy="50"
            r="45"
          />
        </clipPath>
      </defs>

      <!-- 2. BACK OF THE RING: upper half, behind the body -->
      <g
        v-if="hasRings && type !== 'star' && type !== 'irregular'"
        transform="rotate(-22 50 50)"
      >
        <path
          :d="rings.back"
          :fill="ringColor"
          class="opacity-70"
        />
      </g>

      <!-- 3. SUN RAYS: behind the central disc -->
      <path
        v-if="type === 'star'"
        :d="sunRaysPath"
        :fill="color"
      />

      <!-- 4. BODY: everything below is clipped to the silhouette -->
      <g :clip-path="`url(#${uid}-clip)`">
        <path
          v-if="type === 'irregular'"
          :d="irregularPath"
          :fill="color"
        />
        <circle
          v-else
          cx="50"
          cy="50"
          r="45"
          :fill="color"
        />

        <!-- 5a. CRATERS: terrestrial and irregular bodies -->
        <template v-if="type === 'terrestrial' || type === 'irregular'">
          <circle
            v-for="(crater, index) in craters"
            :key="index"
            :cx="crater.cx"
            :cy="crater.cy"
            :r="crater.r"
            :fill="secondaryColor"
            class="opacity-25"
          />
        </template>

        <!-- 5b. ATMOSPHERIC BANDS: gas giants -->
        <template v-if="type === 'gas'">
          <path
            v-for="(band, index) in bands"
            :key="index"
            :d="band.d"
            :fill="secondaryColor"
            :style="{ opacity: band.opacity }"
          />
        </template>

        <!-- 6. CRESCENT SHADE: body disc minus an offset circle, reaching the rim -->
        <path
          v-if="hasShadow && type !== 'star'"
          d="M 5 50 A 45 45 0 1 0 95 50 A 45 45 0 1 0 5 50 Z M 35 45 m -38 0 a 38 38 0 1 0 76 0 a 38 38 0 1 0 -76 0 Z"
          fill="#000000"
          fill-rule="evenodd"
          class="opacity-25"
        />
      </g>

      <!-- 7. FRONT OF THE RING: lower half, in front of the body -->
      <g
        v-if="hasRings && type !== 'star' && type !== 'irregular'"
        transform="rotate(-22 50 50)"
      >
        <path
          :d="rings.front"
          :fill="ringColor"
          class="opacity-90"
        />
      </g>
    </svg>
  </div>
</template>
