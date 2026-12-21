/**
 * Zod schemas for the catalog search endpoint (`GET /api/search`).
 *
 * @module domains/search/schemas/catalog-search-schema
 */
import { z } from 'zod'
import { musicCardSchema } from '@music/schemas/music-card-schema'
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import { queryText } from '@shared/schemas/query-schema'
import {
  CATALOG_SEARCH_API_TYPES,
  SEARCH_QUERY_MIN_LENGTH,
} from '@search/constants'
import {
  animeSearchCardSchema,
  artistSearchCardSchema,
  characterSearchCardSchema,
  magazineSearchCardSchema,
  mangaSearchCardSchema,
  staffSearchCardSchema,
  studioSearchCardSchema,
} from './catalog-search-card-schema'

/**
 * **Request query schema** — catalog search parameters.
 *
 * @remarks
 * | Field | Validation |
 * |-------|------------|
 * | `q` | trimmed string, 3–100 chars, no control characters |
 * | `type` | `anime \| manga \| music \| characters \| artists \| staff \| studios \| magazines`, default `anime` |
 * | `page` | `z.coerce.number().int().min(1).max(10_000).default(1)` |
 * | `limit` | `z.coerce.number().int().min(1).max(100).default(10)` |
 */
export const catalogSearchQuerySchema = z.object({
  q: queryText(SEARCH_QUERY_MIN_LENGTH, 100),
  type: z.enum(CATALOG_SEARCH_API_TYPES).default('anime'),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
})

/** **Request schema** for `GET /api/search`. */
export const catalogSearchRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: catalogSearchQuerySchema,
  body: z.unknown().optional(),
})

/**
 * **Response schema** — enriched cards of the searched catalog.
 *
 * @see {@link animeSearchCardSchema} and its siblings for the search-only fields
 */
export const catalogSearchResponseSchema = createApiResponseSchema(
  z.union([
    z.array(animeSearchCardSchema),
    z.array(mangaSearchCardSchema),
    z.array(musicCardSchema),
    z.array(characterSearchCardSchema),
    z.array(artistSearchCardSchema),
    z.array(staffSearchCardSchema),
    z.array(studioSearchCardSchema),
    z.array(magazineSearchCardSchema),
  ])
)
