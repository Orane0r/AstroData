import { DEFAULT_PAGE_SIZE } from '~~/shared/constants/page'
import { SORT_ORDERS } from '~~/shared/constants/sorting'
import z from 'zod'

export const PAGINATION_QUERY_SCHEMA = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(DEFAULT_PAGE_SIZE)
})

export function createSortingQuerySchema<const T extends readonly [string, ...string[]]>(columns: T) {
  return z.object({
    sortBy: z.enum(columns).optional(),
    sortOrder: z.enum(SORT_ORDERS).default('asc')
  })
}
