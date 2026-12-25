import type { CatalogSortColumn, SortOrder } from '~~/shared/constants/catalog'

export const useCatalogStore = defineStore('catalog', () => {
  const selectedTypes = ref<CelestialBodyType[]>(['Moon', 'Planet'])
  const search = ref('')
  const page = ref(1)
  const sortBy = ref<CatalogSortColumn | null>(null)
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

  function setSorting(column: CatalogSortColumn | null, order: SortOrder = 'asc') {
    sortBy.value = column
    sortOrder.value = order
  }

  return { selectedTypes, search, page, sortBy, sortOrder, toggleType, setSorting }
})
