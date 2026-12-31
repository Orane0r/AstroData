<script setup lang="ts">
import type { BreadcrumbItem } from '@nuxt/ui'

import { breakpointsTailwind, useBreakpoints, useMounted } from '@vueuse/core'

import { formatNumber } from '~/utils/format-number'
import { getBodyTexture } from '~/utils/textures'
import type { CelestialBodyDetail } from '~~/shared/types/api'
import { kelvinToCelsius, kmToAU, valueToScientific } from '~~/shared/utils/conversion'
import { scaleToMax } from '~~/shared/utils/maths'
import { useBodyTypeConfig } from '../../utils/front-config'
import { BODY_TYPES_WITH_MOONS } from '~~/shared/constants/db.js'
import { ATTRIBUTE_ICONS, GALLERY_ICONS } from '~/constants/icons'

type RadarDatum = {
  metric: string
  body: number
  average: number
}

const route = useRoute()
const { t, locale } = useI18n()

const BODY_TYPE_CONFIG = useBodyTypeConfig()

const is3DViewOpen = ref(false)

const { data: body, error: bodyError } = await useFetch<CelestialBodyDetail>(`/api/celestial-bodies/${route.params.slug}`)

const isStarBody = computed(() => body.value != null && 'star' in body.value)
const solarBody = computed(() => {
  const current = body.value
  return current && !('star' in current) ? current : null
})

// Unknown slug (including legacy numeric URLs): show a 404 page instead of a broken sheet.
if (bodyError.value) {
  throw createError({
    status: bodyError.value.statusCode ?? 500,
    statusText: bodyError.value.statusText || 'Celestial body not found.',
    fatal: true
  })
}

// The page component is reused between two slugs: don't keep the previous body's 3D view open.
watch(() => route.params.slug, () => {
  is3DViewOpen.value = false
})

const canShow3DView = computed(() => Boolean(body.value?.imageUrl && getBodyTexture(body.value.slug)))

const toggle3DLabel = computed(() => is3DViewOpen.value
  ? t('body_sheet.view_image')
  : t('body_sheet.view_3d'))

const toggle3DIcon = computed(() => is3DViewOpen.value
  ? GALLERY_ICONS.images
  : GALLERY_ICONS.threeD)

function toggle3DView() {
  is3DViewOpen.value = !is3DViewOpen.value
}

// Parallel for time saving
const [
  { data: averages },
  { data: moons }
] = await Promise.all([
  useFetch('/api/celestial-bodies/averages', {
    query: {
      type: body.value?.type
    }
  }),
  useFetch<CelestialBody[]>(`/api/celestial-bodies/${route.params.slug}/moons`)
])
// Both next fetches use the lazy option, so they only run after the page is rendered and the user can see the skeletons and because they lay on external APIs.
const { data: description, status: descriptionStatus } = useLazyFetch<{ lang: string, extract: string } | null>(
  `/api/celestial-bodies/${route.params.slug}/description`,
  {
    query: { lang: locale },
    watch: [locale]
  }
)
const {
  data: images,
  page,
  pageSize,
  status: imagesStatus,
  error: imagesError,
  refresh: imagesRefresh
} = await usePaginationFetch<CelestialBodyImage>(
  `/api/celestial-bodies/${route.params.slug}/images`,
  { lazy: true }
)

const breakpoints = useBreakpoints(breakpointsTailwind)
const isMounted = useMounted()

// Keep the gallery skeleton at 3 rows, following the grid's column count.
const gallerySkeletonCount = computed(() => {
  if (!isMounted.value) {
    return 6
  }
  if (breakpoints.xl.value) {
    return 15
  }
  if (breakpoints.lg.value) {
    return 12
  }
  if (breakpoints.sm.value) {
    return 9
  }
  return 6
})

const selectedImageIndex = ref<number | null>(null)

const selectedImage = computed(() => {
  if (selectedImageIndex.value === null) {
    return null
  }
  return images.value?.data?.[selectedImageIndex.value] ?? null
})

const isGalleryDialogOpened = computed({
  get: () => selectedImage.value !== null,
  set: (open) => {
    if (!open) {
      selectedImageIndex.value = null
    }
  }
})

function openImage(index: number) {
  selectedImageIndex.value = index
}

const imageDateFormatter = computed(
  () => new Intl.DateTimeFormat(locale.value, { dateStyle: 'long' })
)

function formatImageDate(date: Date | string) {
  return imageDateFormatter.value.format(new Date(date))
}

interface Characteristic {
  label: string
  icon: string
  value?: string
  scientific?: {
    value: number
    exponent: number
    unit: string
  }
}

const characteristics = computed<Characteristic[]>(() => {
  if (!body.value) {
    return []
  }

  if ('star' in body.value) {
    const { star } = body.value
    return [
      {
        label: t('attributes.radius'),
        value: star.radiusSolar != null
          ? `${formatNumber(star.radiusSolar)} ${t('units.solarRadius')}`
          : '—',
        icon: ATTRIBUTE_ICONS.radius
      },
      {
        label: t('attributes.mass'),
        value: star.massSolar != null
          ? `${formatNumber(star.massSolar)} ${t('units.solarMass')}`
          : '—',
        icon: ATTRIBUTE_ICONS.mass
      },
      {
        label: t('attributes.average_temperature'),
        value: star.temperatureK != null
          ? `${formatNumber(star.temperatureK)} ${t('units.kelvin')}`
          : '—',
        icon: ATTRIBUTE_ICONS.temperature
      },
      {
        label: t('attributes.luminosity'),
        value: `${formatNumber(star.luminositySolar)} ${t('units.solarLuminosity')}`,
        icon: ATTRIBUTE_ICONS.luminosity
      },
      {
        label: t('attributes.distance'),
        value: star.distancePc != null
          ? `${formatNumber(star.distancePc)} ${t('units.parsec')}`
          : '—',
        icon: ATTRIBUTE_ICONS.distance
      },
      {
        label: t('attributes.spectral_type'),
        value: star.spectralType ?? '—',
        icon: ATTRIBUTE_ICONS.spectrum
      },
      {
        label: t('attributes.apparent_magnitude'),
        value: formatNumber(star.apparentMag),
        icon: ATTRIBUTE_ICONS.magnitude
      },
      {
        label: t('attributes.absolute_magnitude'),
        value: formatNumber(star.absoluteMag),
        icon: ATTRIBUTE_ICONS.magnitude
      },
      {
        label: t('attributes.constellation'),
        value: star.constellation ?? '—',
        icon: ATTRIBUTE_ICONS.orbit
      }
    ]
  }

  return [
    ...(BODY_TYPES_WITH_MOONS.has(body.value.type)
      ? [
          {
            label: t('attributes.moons'),
            value: `${moons.value?.length ?? 0}`,
            icon: ATTRIBUTE_ICONS.moons
          }
        ]
      : []),
    {
      label: t('attributes.mean_radius'),
      value: `${formatNumber(body.value.meanRadiusKm)} ${t('units.km')}`,
      icon: ATTRIBUTE_ICONS.radius
    },
    {
      label: t('attributes.distance_from_sun'),
      value: `${formatNumber(body.value.semimajorAxisKm)} ${t('units.km')} (${formatNumber(kmToAU(body.value.semimajorAxisKm))} ${t('units.au')})`,
      icon: ATTRIBUTE_ICONS.distance
    },
    {
      label: t('attributes.average_temperature'),
      value: body.value.averageTemperatureK != null
        ? `${formatNumber(kelvinToCelsius(body.value.averageTemperatureK))} ${t('units.C')}`
        : '—',
      icon: ATTRIBUTE_ICONS.temperature
    },
    {
      label: t('attributes.sideral_orbit'),
      value: `${formatNumber(body.value.sideralOrbitDays / 365.25, 1)} ${t('units.years')}`,
      icon: ATTRIBUTE_ICONS.orbit
    },
    {
      label: t('attributes.sideral_rotation'),
      value: `${formatNumber(body.value.sideralRotationHours, 1)} ${t('units.h')}`,
      icon: ATTRIBUTE_ICONS.rotation
    },
    {
      label: t('attributes.inclination'),
      value: `${formatNumber(body.value.axialTiltDeg, 0)} ${t('units.°')}`,
      icon: ATTRIBUTE_ICONS.inclination
    },
    {
      label: t('attributes.mass'),
      icon: ATTRIBUTE_ICONS.mass,
      value: '—',
      scientific: body.value.massKg
        ? {
            ...valueToScientific(body.value.massKg),
            unit: t('units.kg')
          }
        : undefined
    },
    {
      label: t('attributes.density'),
      value: `${formatNumber(body.value.densityGCm3)} ${t('units.g/cm3')}`,
      icon: ATTRIBUTE_ICONS.density
    },
    {
      label: t('attributes.gravity'),
      value: `${formatNumber(body.value.gravityMS2)} ${t('units.m/s²')}`,
      icon: ATTRIBUTE_ICONS.gravity
    }
  ]
})

const items = ref<BreadcrumbItem[]>([
  {
    label: t('menus.catalog'),
    to: '/catalog'
  },
  {
    label: body.value?.name,
    active: true
  }
])

// Each metric is scaled on its own: the larger of (body, average) = 100.
// `decades` = log scale for metrics spanning several orders of magnitude.
const radarChartData = computed<RadarDatum[]>(() => {
  if (!body.value || !averages.value || 'star' in body.value) {
    return []
  }

  const { data: avg } = averages.value
  const b = body.value
  const metrics: { label: string, body: number, average: number | null, decades?: number }[] = [
    {
      label: t('attributes.mass'),
      body: b.massKg ?? 0,
      average: avg.massKg ?? 0,
      decades: 6
    },
    { label: t('attributes.radius'), body: b.meanRadiusKm, average: avg.meanRadiusKm, decades: 3 },
    { label: t('attributes.gravity'), body: b.gravityMS2, average: avg.gravityMS2 },
    // Kelvin, not Celsius: a ratio needs a zero that means "nothing"
    { label: t('attributes.abbreviated.temperature'), body: b.averageTemperatureK ?? 0, average: avg.averageTemperatureK },
    { label: t('attributes.moons'), body: moons.value?.length ?? 0, average: avg.moons, decades: 2 }
  ]

  return metrics.map(({ label, body, average, decades }) => {
    const [scaledBody = 0, scaledAverage = 0] = scaleToMax([body, average ?? 0], decades)
    return { metric: label, body: scaledBody, average: scaledAverage }
  })
})

const categories = computed<Record<string, BulletLegendItemInterface>>((): Record<string, BulletLegendItemInterface> => {
  const current = body.value
  if (!current) {
    return {}
  }

  return {
    body: { name: current.name },
    average: { name: t('radar.average', { type: BODY_TYPE_CONFIG[current.type].pluralLabel.toLocaleLowerCase() }) }
  }
})

const celestialBodySvg = computed(() => {
  const current = body.value!

  if ('star' in current) {
    return getCelestialBodySvgProps({ slug: current.slug, type: current.type, meanRadiusKm: 0 })
  }

  return getCelestialBodySvgProps(current)
})
</script>

<!-- No body, no sheet (UPage): an unknown slug throws above and lets the error page show. -->
<template>
  <UPage v-if="body">
    <UPageBody>
      <UBreadcrumb :items="items" />
      <div class="flex flex-col md:flex-row gap-4">
        <div class="flex-1 min-h-50">
          <template v-if="body.imageUrl">
            <div
              v-if="canShow3DView"
              class="mt-2 flex justify-end"
            >
              <UButton
                class="mb-4"
                variant="outline"
                size="sm"
                :icon="toggle3DIcon"
                :label="toggle3DLabel"
                :aria-pressed="is3DViewOpen"
                @click="toggle3DView"
              />
            </div>
            <LazyViewerCelestialBody
              v-if="is3DViewOpen && solarBody"
              :slug="solarBody.slug"
              :type="solarBody.type"
              :mean-radius="solarBody.meanRadiusKm"
              :rings="solarBody.rings ?? []"
              :rotation-period="solarBody.sideralRotationHours"
              :axial-tilt="solarBody.axialTiltDeg"
            />
            <NuxtImg
              v-else
              :src="body.imageUrl"
              :alt="body.name"
              fit="contain"
              class="w-full rounded-xl"
            />
          </template>
          <CelestialBodySvg
            v-else
            v-bind="celestialBodySvg"
            class="max-h-125"
          />
        </div>
        <div class="flex-2 min-h-50 flex flex-col gap-4">
          <h1 class="text-3xl  sm:text-4xl font-bold text-highlighted">
            {{ body?.name }}
          </h1>
          <USkeleton
            v-if="descriptionStatus === 'pending'"
            class="h-24 w-full"
          />
          <p
            v-else-if="description"
            :lang="description.lang"
            class="text-muted text-justify hyphens-auto"
          >
            {{ description.extract }}
          </p>
          <ULink
            v-if="body?.wikipedia"
            :to="body.wikipedia"
            target="_blank"
            class="mt-auto inline-flex items-center gap-1 text-sm text-primary"
          >
            {{ $t('body_sheet.wikipedia') }}
          </ULink>
        </div>
      </div>
      <div class="flex flex-col md:flex-row gap-4">
        <UCard
          class="flex-1"
          :title="$t('body_sheet.characteristics')"
          :ui="{ body: 'py-2 sm:py-2' }"
        >
          <div class="divide-y divide-default">
            <div
              v-for="characteristic in characteristics"
              :key="characteristic.label"
              class="flex items-center gap-3 py-3"
            >
              <UAvatar
                class="rounded-lg"
                color="secondary"
                :icon="characteristic.icon"
              />
              <span class="text-sm text-muted">
                {{ characteristic.label }}
              </span>
              <span class="ml-auto text-right text-sm font-semibold tabular-nums text-highlighted">
                <ScientificNotation
                  v-if="characteristic.scientific"
                  v-bind="characteristic.scientific"
                />
                <template v-else>
                  {{ characteristic.value }}
                </template>
              </span>
            </div>
          </div>
        </UCard>
        <!-- TODO adapter les caractéristiques et le radar en fonction du type étoile (adapter aussi les branches du radar pour les autres sous types du système solaire) -->
        <UCard
          v-if="!isStarBody"
          class="flex flex-1 flex-col"
          :title="$t('body_sheet.profile')"
          :ui="{ body: 'flex flex-1 flex-col p-0 sm:p-0' }"
        >
          <div
            class="min-h-0 flex-1 [&_.v-charts-active-dot]:hidden [&_.vue-chrts]:h-full [&_.vcharts-responsive-container]:h-full!"
          >
            <!-- TODO adapter les indicateurs en fonction du type de l'objet (ex : ne pas mettre le nombre de lunes si c'est une lune) -->
            <RadarChart
              :data="radarChartData"
              :categories="categories"
              data-key="metric"
              :height="480"
              :fill-opacity="0.15"
              :legend-position="LegendPosition.BottomCenter"
              hide-radius-axis
              hide-tooltip
            />
          </div>
        </UCard>
      </div>
      <UCard
        :title="$t('body_sheet.gallery')"
      >
        <div
          v-if="imagesStatus === 'pending'"
          class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
        >
          <USkeleton
            v-for="i in gallerySkeletonCount"
            :key="i"
            class="aspect-square rounded-lg"
          />
        </div>

        <EmptyState
          v-else-if="!images?.data?.length"
          :status="imagesStatus"
          :error="imagesError"
          @retry="imagesRefresh"
        />

        <div
          v-else
          class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
        >
          <UButton
            v-for="(image, index) in images.data"
            :key="index"
            color="neutral"
            variant="ghost"
            block
            :ui="{ base: 'group relative aspect-square overflow-hidden rounded-lg bg-elevated p-0' }"
            :title="image.title"
            :aria-label="image.title"
            @click="openImage(index)"
          >
            <NuxtImg
              :src="image.thumbnail.url"
              :alt="image.title"
              loading="lazy"
              class="size-full object-cover transition duration-300 group-hover:scale-105"
            />
            <span
              class="absolute inset-x-0 bottom-0 line-clamp-2 bg-linear-to-t from-black/80 to-transparent p-2 text-left text-xs font-medium text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100"
            >
              {{ image.title }}
            </span>
          </UButton>
        </div>

        <template #footer>
          <UPagination
            v-if="imagesStatus === 'success' && (images?.data?.length ?? 0) > 0"
            v-model:page="page"
            :total="images?.total"
            :items-per-page="pageSize"
            show-edges
            class="flex justify-center"
          />
        </template>
      </UCard>

      <!-- TODO des fois la version agrandie affiche une image cassée -->
      <UModal
        v-model:open="isGalleryDialogOpened"
        :title="selectedImage?.title"
        :ui="{ content: 'sm:max-w-4xl', footer: 'justify-between' }"
      >
        <template #body>
          <div
            v-if="selectedImage"
            class="space-y-4"
          >
            <div class="flex max-h-[70vh] items-center justify-center overflow-hidden rounded-lg bg-elevated">
              <NuxtImg
                :src="selectedImage.fullSize.url"
                :alt="selectedImage.title"
                class="max-h-[70vh] w-auto max-w-full object-contain"
              />
            </div>
            <p
              v-if="selectedImage.description"
              class="max-h-40 overflow-y-auto text-sm text-muted whitespace-pre-line"
            >
              {{ selectedImage.description }}
            </p>
            <p
              v-if="selectedImage.date"
              class="text-xs text-dimmed"
            >
              {{ formatImageDate(selectedImage.date) }}
            </p>
          </div>
        </template>
      </UModal>
    </UPageBody>
  </UPage>
</template>
