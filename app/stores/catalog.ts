import type { CatalogSortColumn } from '~~/shared/constants/catalog'
import type { SortOrder } from '~~/shared/constants/sorting'

export const useCatalogStore = defineStore('catalog', () => {
  const selectedTypes = ref<CelestialBodyType[]>(['Moon', 'Planet'])
  const search = ref('')
  const page = ref(1)
  const sortBy = ref<CatalogSortColumn>()
  const sortOrder = ref<SortOrder>('asc')

  /**
   * Reassigns the array instead of pushing into it: `watch` sources are not
   * deep by default, so a mutation would not retrigger `useFetch`.
   */
  function toggleType(type: CelestialBodyType) {
    selectedTypes.value = selectedTypes.value.includes(type)
      ? selectedTypes.value.filter(selected => selected !== type)
      : [...selectedTypes.value, type]
  }

  function setSorting(column: CatalogSortColumn | undefined, order: SortOrder = 'asc') {
    sortBy.value = column
    sortOrder.value = order
  }

  return {
    selectedTypes,
    search,
    page,
    sortBy,
    sortOrder,
    toggleType,
    setSorting
  }
})
