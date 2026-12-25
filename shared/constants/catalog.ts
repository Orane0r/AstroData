export const CATALOG_SORT_COLUMNS = ['name', 'type', 'radius', 'volume', 'mass'] as const

export type CatalogSortColumn = typeof CATALOG_SORT_COLUMNS[number]

export const SORT_ORDERS = ['asc', 'desc'] as const

export type SortOrder = typeof SORT_ORDERS[number]
