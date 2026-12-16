/**
 * Zod schemas for anime list and filter API payloads.
 *
 * @module domains/anime/schemas/anime-list-schema
 */
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import { animeCardSchema } from '@anime/schemas/anime-card-schema'
import {
  ANIME_PRODUCER_ROLES,
  animeSortFields,
  FILTER_FACET_MAX_ITEMS,
  FILTER_TEXT_MAX_LENGTH,
  MAX_UPCOMING_YEARS,
  isProducerIdsInRange,
  PRODUCER_IDS_PATTERN,
} from '@anime/constants'
import { z } from 'zod'
import { queryNumber } from '@shared/schemas/query-schema'
import { refineRange } from '@shared/schemas/range-refinement'

/**
 * **Request query schema** — raw query parameters for anime list requests.
 *
 * @remarks
 * | Field | Validation |
 * |-------|------------|
 * | `page` | `z.coerce.number().int().min(1).default(1)` |
 * | `limit` | `z.coerce.number().int().min(1).max(100).default(10)` |
 * | `genre` | optional string (comma-separated at route; normalized to array in mapper) |
 * | `status` | optional string |
 * | `rating` | optional string |
 * | `year` | `z.coerce.number().int().min(1900).max(current year + 5).optional()` |
 * | `yearFrom` / `yearTo` | same bounds as `year`; inclusive era range, `yearFrom` ≤ `yearTo` |
 * | `type` | optional string |
 * | `query` | optional search string |
 * | `season` | optional string |
 * | `scoreMin` / `scoreMax` | `z.coerce.number().min(0).max(10).optional()` |
 * | `sort` | optional enum `score \| year \| title \| popularity \| relevance` |
 * | `order` | optional enum `asc \| desc` |
 */
const scoreBoundSchema = z.coerce.number().min(0).max(10)

/** Release year accepted by `year`, `yearFrom` and `yearTo`. */
const yearSchema = z.coerce
  .number()
  .int()
  .min(1900)
  .max(new Date().getFullYear() + MAX_UPCOMING_YEARS)

/** Facet value: one string, a comma list, or a repeated query key. */
const filterTextSchema = z.string().trim().max(FILTER_TEXT_MAX_LENGTH)

const facetParamSchema = z.union([
  z.string().max(FILTER_TEXT_MAX_LENGTH),
  z.array(z.string().max(FILTER_TEXT_MAX_LENGTH)).max(FILTER_FACET_MAX_ITEMS),
])

/** Whitelisted sort field union derived from {@link animeSortFields}. */
export type AnimeSortField = (typeof animeSortFields)[number]

/**
 * Parental-control cache variant: `safe` excludes adult ratings (default,
 * fail-closed), `full` includes them for an opted-in user. Server-derived —
 * never a client query param.
 */
export type ParentalVariant = 'safe' | 'full'

export const animeFiltersParamsSchema = z.object({
  page: queryNumber(z.coerce.number().int().min(1).max(10_000).default(1)),
  limit: queryNumber(z.coerce.number().int().min(1).max(100).default(10)),
  genre: facetParamSchema.optional(),
  demographic: facetParamSchema.optional(),
  status: facetParamSchema.optional(),
  rating: facetParamSchema.optional(),
  year: queryNumber(yearSchema.optional()),
  yearFrom: queryNumber(yearSchema.optional()),
  yearTo: queryNumber(yearSchema.optional()),
  type: facetParamSchema.optional(),
  query: filterTextSchema.optional(),
  season: filterTextSchema.optional(),
  scoreMin: queryNumber(scoreBoundSchema.optional()),
  scoreMax: queryNumber(scoreBoundSchema.optional()),
  producer: z
    .string()
    .regex(PRODUCER_IDS_PATTERN)
    .refine(isProducerIdsInRange, 'producer id exceeds the int32 range')
    .optional(),
  producerRole: z.enum(ANIME_PRODUCER_ROLES).optional(),
  sort: z.enum(animeSortFields).optional(),
  order: z.enum(['asc', 'desc']).optional(),
})

/**
 * **Normalized filters** — after {@link mapAnimeFilters}; used by repos and cache keys.
 *
 * @remarks
 * Extends params schema with `genre` / `status` / `rating` / `type` as `string[]`.
 */
export const animeFiltersSchema = animeFiltersParamsSchema.extend({
  genre: z.array(z.string()).optional(),
  demographic: z.array(z.string()).optional(),
  status: z.array(z.string()).optional(),
  rating: z.array(z.string()).optional(),
  type: z.array(z.string()).optional(),
  producer: z.array(z.number().int().positive()).optional(),
  // Server-derived parental variant (not a client query param); folded into the
  // cache key so `safe` and `full` results never mix.
  parentalVariant: z.enum(['safe', 'full']).optional(),
})

/**
 * Boundary refinements applied to the raw query at the request edge:
 * - `scoreMin` MUST be ≤ `scoreMax` when both are present.
 * - `yearFrom` MUST be ≤ `yearTo` when both are present.
 * - `relevance` sort requires a non-empty (post-trim) `query`.
 *
 * @remarks
 * Kept off {@link animeFiltersParamsSchema} so that schema stays a plain
 * `ZodObject` extendable by {@link animeFiltersSchema}.
 */
const refinedFiltersQuerySchema = animeFiltersParamsSchema.superRefine(
  (value, ctx) => {
    refineRange(value, ctx, 'scoreMin', 'scoreMax')
    refineRange(value, ctx, 'yearFrom', 'yearTo')
    if (value.sort === 'relevance' && !value.query?.trim()) {
      ctx.addIssue({
        code: 'custom',
        path: ['sort'],
        message: 'relevance sort requires a non-empty query',
      })
    }
  }
)

/**
 * **Full request schema** for `GET /api/anime` (list).
 */
export const animeListRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: refinedFiltersQuerySchema,
  body: z.unknown().optional(),
})

/**
 * **Response schema** — paginated cards (total count returned separately by route).
 */
export const animeListResponseSchema = createApiResponseSchema(
  z.array(animeCardSchema)
)
