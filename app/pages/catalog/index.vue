<script lang="ts" setup>
import type { TableColumn, TableRow } from '@nuxt/ui'
import round from 'lodash/round'
import sum from 'lodash/sum'
import { refDebounced } from '@vueuse/core'

import type { CelestialBodyDetail } from '~~/shared/types/api'
import { Unit } from '~~/shared/types/unit'
import { valueToScientific } from '~~/shared/utils/conversion'
import { getCelestialBodySvgProps } from '~/utils/celestial-body-svg'
import { useUnitConfig } from '../../utils/front-config'

const UBadge = resolveComponent('UBadge')
const UAvatar = resolveComponent('UAvatar')
const ScientificNotation = resolveComponent('ScientificNotation')
const CelestialBodySvg = resolveComponent('CelestialBodySvg')

const { t } = useI18n()
const BODY_TYPE_CONFIG = useBodyTypeConfig()
const UNIT_CONFIG = useUnitConfig()

const { selectedTypes, search, page, toggleType } = useCatalogFilters()

const debouncedSearch = refDebounced(search, 300)

const { data: count, pending: countLoading } = await useFetch('/api/celestial-bodies/count')
const {
  data: bodiesResult,
  pageSize,
  pending: bodiesLoading,
  status: bodiesStatus,
  error: bodiesError,
  refresh: bodiesRefresh
} = await usePaginationFetch<CelestialBodyDetail>('/api/celestial-bodies', {
  page,
  query: {
    types: selectedTypes,
    search: debouncedSearch
  },
  watch: [selectedTypes, debouncedSearch]
})

const bodies = computed(() => bodiesResult.value?.data ?? [])
const total = computed(() => bodiesResult.value?.total ?? 0)

const { data: types } = await useFetch('/api/celestial-bodies/types')

const columns: TableColumn<CelestialBodyDetail>[] = [
  {
    accessorKey: 'imageUrl',
    header: '',
    meta: {
      class: {
        th: 'w-0',
        td: 'w-0 whitespace-nowrap'
      }
    },
    cell: ({ row }) => {
      const image = row.getValue('imageUrl')
      if (image) {
        return h(UAvatar, {
          src: image,
          alt: row.original.name,
          size: '2xl',
          class: 'rounded-xl'
        })
      }
      return h('div', { class: 'size-12 shrink-0' }, [
        h(CelestialBodySvg, getCelestialBodySvgProps({
          slug: row.original.slug,
          type: row.original.type,
          meanRadiusKm: 'meanRadiusKm' in row.original ? row.original.meanRadiusKm : 0,
          rings: 'rings' in row.original ? row.original.rings : undefined
        }))
      ])
    }
  },
  {
    accessorKey: 'name',
    header: t('attributes.name'),
    cell: ({ getValue }) => {
      const name = getValue()
      return name || '–'
    }
  },
  {
    accessorKey: 'type',
    header: t('attributes.type'),
    cell: ({ row }) => {
      const type = row.getValue('type')
      const config = BODY_TYPE_CONFIG[type as keyof typeof BODY_TYPE_CONFIG]
      return config
        ? h(UBadge, {
            class: 'rounded-full',
            variant: 'subtle',
            color: config.color,
            icon: config.icon
          }, () => config.label)
        : '–'
    }
  },
  // TODO refactoriser le traitement en fonction de si c'est une étoile ou un objet du système solaire
  {
    id: 'radius',
    header: t('attributes.size'),
    accessorFn: row => 'meanRadiusKm' in row ? row.meanRadiusKm : row.star.radiusSolar,
    cell: ({ row }) => {
      const body = row.original
      if ('meanRadiusKm' in body) {
        return `${round(body.meanRadiusKm)} ${UNIT_CONFIG[Unit.Kilometer]}`
      }
      if (body.star.radiusSolar == null) return '–'
      return `${round(body.star.radiusSolar, 2)} ${UNIT_CONFIG[Unit.SolarRadius]}`
    },
    meta: {
      class: {
        td: 'text-right'
      }
    }
  },
  {
    id: 'volume',
    header: t('attributes.volume'),
    accessorFn: row => 'meanRadiusKm' in row ? row.volumeKm3 : null,
    cell: ({ row }) => {
      const body = row.original
      if (!('meanRadiusKm' in body) || body.volumeKm3 == null) return '–'
      return h(ScientificNotation, {
        ...valueToScientific(body.volumeKm3),
        unit: UNIT_CONFIG[Unit.CubicKilometer]
      })
    },
    meta: {
      class: {
        td: 'text-right'
      }
    }
  },
  {
    id: 'mass',
    header: t('attributes.mass'),
    accessorFn: row => 'meanRadiusKm' in row ? row.massKg : row.star.massSolar,
    cell: ({ row }) => {
      const body = row.original
      if ('meanRadiusKm' in body) {
        if (body.massKg == null) return '–'
        return h(ScientificNotation, {
          ...valueToScientific(body.massKg),
          unit: UNIT_CONFIG[Unit.Kilogram]
        })
      }
      if (body.star.massSolar == null) return '–'
      return `${round(body.star.massSolar, 2)} ${UNIT_CONFIG[Unit.SolarMass]}`
    },
    meta: {
      class: {
        td: 'text-right'
      }
    }
  }
]

const totalCount = computed(() => {
  if (!count.value) return 0
  return sum(Object.values(count.value))
})

const onClickRow = async (row: TableRow<CelestialBodyDetail>) => {
  await navigateTo(`/catalog/${row.original.slug}`)
}
</script>

<template>
  <UPage>
    <UPageHeader
      :title="$t('catalog.title')"
    >
      <template #description>
        <template v-if="countLoading">
          <USkeleton class="h-6 w-150" />
        </template>
        <template v-else>
          {{ $t('catalog.description', { count: totalCount }) }}
        </template>
      </template>
    </UPageHeader>

    <UPageBody
      :ui="{ base: 'mt-5 space-y-5 pb-5' }"
    >
      <UInput
        v-model="search"
        type="search"
        class="sm:min-w-100"
        :placeholder="$t('catalog.search_placeholder')"
        clear
      />

      <div class="flex flex-row gap-2">
        <template v-if="countLoading">
          <USkeleton
            v-for="i in 6"
            :key="i"
            class="h-6 w-20 rounded-full"
          />
        </template>
        <template v-else>
          <UBadge
            v-for="type in types"
            :key="type"
            :label="BODY_TYPE_CONFIG[type]!.label"
            :variant="selectedTypes.includes(type) ? 'subtle' : 'outline'"
            :color="selectedTypes.includes(type) ? BODY_TYPE_CONFIG[type]!.color : 'neutral'"
            :icon="BODY_TYPE_CONFIG[type]!.icon"
            class="rounded-full cursor-pointer"
            @click="toggleType(type)"
          >
            <template #trailing>
              <span class="text-dimmed pl-2">
                {{ formatNumber(count![type]) }}
              </span>
            </template>
          </UBadge>
        </template>
      </div>

      <!-- TODO sorting -->

      <UTable
        :data="bodies"
        :columns
        :loading="bodiesLoading"
        sticky
        @select="(_, row) => onClickRow(row)"
      >
        <template #empty>
          <EmptyState
            :status="bodiesStatus"
            :error="bodiesError"
            @retry="bodiesRefresh"
          />
        </template>
      </UTable>

      <UPagination
        v-if="bodiesStatus === 'success' && bodies.length > 0"
        v-model:page="page"
        :total="total"
        :items-per-page="pageSize"
        show-edges
        class="flex justify-center"
      />
    </UPageBody>
  </UPage>
</template>
