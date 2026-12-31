export const CATALOG_COLUMNS = ['imageUrl', 'name', 'type', 'radius', 'distance', 'temperature'] as const

export type CatalogColumn = typeof CATALOG_COLUMNS[number]

export const CATALOG_SORT_COLUMNS = ['name', 'type', 'radius', 'distance', 'temperature'] as const satisfies readonly Exclude<CatalogColumn, 'imageUrl'>[]

export type CatalogSortColumn = typeof CATALOG_SORT_COLUMNS[number]
