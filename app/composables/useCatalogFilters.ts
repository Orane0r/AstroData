import type { Ref } from 'vue'
import type { CatalogSortColumn, SortOrder } from '~~/shared/constants/catalog'

/**
 * Public contract of the catalog state.
 */
type CatalogFilters = {
  selectedTypes: Ref<CelestialBodyType[]>
  search: Ref<string>
  page: Ref<number>
  sortBy: Ref<CatalogSortColumn | null>
  sortOrder: Ref<SortOrder>
  toggleType: (type: CelestialBodyType) => void
  setSorting: (column: CatalogSortColumn | null, order?: SortOrder) => void
}

export function useCatalogFilters(): CatalogFilters {
  const store = useCatalogStore()
  const { selectedTypes, search, page, sortBy, sortOrder } = storeToRefs(store)

  return {
    selectedTypes,
    search,
    page,
    sortBy,
    sortOrder,
    toggleType: store.toggleType,
    setSorting: store.setSorting
  }
}
