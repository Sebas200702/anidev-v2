/**
 * Zod schemas for the catalog search endpoint (`GET /api/search`).
 *
 * @module domains/search/schemas/catalog-search-schema
 */
import { z } from 'zod'
import { musicCardSchema } from '@music/schemas/music-card-schema'
import { PEOPLE_SEARCH_MIN_LENGTH } from '@people/constants'
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import {
  CATALOG_SEARCH_API_TYPES,
  CATALOG_SEARCH_PEOPLE_TYPES,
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

const isPeopleType = (type: string) =>
  (CATALOG_SEARCH_PEOPLE_TYPES as readonly string[]).includes(type)

/**
 * **Request query schema** — catalog search parameters.
 *
 * @remarks
 * | Field | Validation |
 * |-------|------------|
 * | `q` | trimmed string, 1–100 chars (2+ for `characters` and `staff`) |
 * | `type` | `anime \| manga \| music \| characters \| artists \| staff \| studios \| magazines`, default `anime` |
 * | `page` | `z.coerce.number().int().min(1).max(10_000).default(1)` |
 * | `limit` | `z.coerce.number().int().min(1).max(100).default(10)` |
 */
export const catalogSearchQuerySchema = z
  .object({
    q: z.string().trim().min(1).max(100),
    type: z.enum(CATALOG_SEARCH_API_TYPES).default('anime'),
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  })
  .refine(
    ({ q, type }) =>
      !isPeopleType(type) || q.length >= PEOPLE_SEARCH_MIN_LENGTH,
    {
      path: ['q'],
      message: `Character and staff search need at least ${PEOPLE_SEARCH_MIN_LENGTH} characters`,
    }
  )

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
