import type { Ref } from 'vue'
import type { CatalogSortColumn } from '~~/shared/constants/catalog'
import type { SortOrder } from '~~/shared/constants/sorting'

/**
 * Public contract of the catalog state.
 */
type CatalogFilters = {
  selectedTypes: Ref<CelestialBodyType[]>
  search: Ref<string>
  page: Ref<number>
  sortBy: Ref<CatalogSortColumn | undefined>
  sortOrder: Ref<SortOrder>
  toggleType: (type: CelestialBodyType) => void
  setSorting: (column: CatalogSortColumn | undefined, order?: SortOrder) => void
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
