/**
 * Zod schemas for the trending searches endpoint (`GET /api/search/trending`).
 *
 * @module domains/search/schemas/search-trending-schema
 */
import { z } from 'zod'
import {
  CATALOG_SEARCH_TYPES,
  TRENDING_SEARCH_DEFAULT_LIMIT,
  TRENDING_SEARCH_MAX_LIMIT,
} from '@search/constants'
import { createApiResponseSchema } from '@shared/schemas/api-schema'

/** **Request query schema** — `limit`, `1–12`, default `8`. */
export const searchTrendingQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(TRENDING_SEARCH_MAX_LIMIT)
    .default(TRENDING_SEARCH_DEFAULT_LIMIT),
})

/** Request validator for `GET /api/search/trending`. */
export const searchTrendingRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: searchTrendingQuerySchema,
  body: z.unknown().optional(),
})

/** One trending search: its catalog, text and canonical search page. */
export const searchTrendingEntrySchema = z.object({
  type: z.enum(CATALOG_SEARCH_TYPES),
  query: z.string(),
  href: z.string(),
})

/** Cached payload: the trending list, most run first. */
export const searchTrendingResultSchema = z.array(searchTrendingEntrySchema)

/** **Response schema** — `{ data: TrendingSearch[], status, meta }`. */
export const searchTrendingResponseSchema = createApiResponseSchema(
  searchTrendingResultSchema
)

export type SearchTrendingQuery = z.infer<typeof searchTrendingQuerySchema>
export type TrendingSearch = z.infer<typeof searchTrendingEntrySchema>
