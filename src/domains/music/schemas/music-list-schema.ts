/**
 * Zod schemas for music list and filter API payloads.
 *
 * @module domains/music/schemas/music-list-schema
 */
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import { musicCardSchema } from '@music/schemas/music-card-schema'
import {
  MUSIC_FILTER_TEXT_MAX_LENGTH,
  MUSIC_LIST_SORTS,
  MUSIC_MAX_RELEASE_YEAR,
  MUSIC_MIN_RELEASE_YEAR,
  MUSIC_STREAM_PROVIDERS,
  MUSIC_TYPE_CODE_BY_LABEL,
  MUSIC_TYPE_CODES,
} from '@music/constants'
import { splitProviderParam } from '@music/mappers/music-filters/helpers'
import { queryNumber } from '@shared/schemas/query-schema'
import { refineRange } from '@shared/schemas/range-refinement'
import { z } from 'zod'

const knownProviders: readonly string[] = MUSIC_STREAM_PROVIDERS

/** `?provider=spotify,apple` or repeated `?provider=` params. */
const providerParamSchema = z
  .union([z.string(), z.array(z.string())])
  .refine(
    (value) =>
      splitProviderParam(value).every((provider) =>
        knownProviders.includes(provider)
      ),
    { message: `provider must be one of ${MUSIC_STREAM_PROVIDERS.join(', ')}` }
  )

/** Release year accepted by `year`, `yearFrom` and `yearTo`. */
const releaseYearSchema = z.coerce
  .number()
  .int()
  .min(MUSIC_MIN_RELEASE_YEAR)
  .max(MUSIC_MAX_RELEASE_YEAR)

/**
 * **Request query schema** — raw query parameters for music list requests.
 *
 * @remarks
 * | Field | Validation |
 * |-------|------------|
 * | `page` | `z.coerce.number().int().min(1).default(1)` |
 * | `limit` | `z.coerce.number().int().min(1).max(100).default(10)` |
 * | `type` | optional — `OP`, `ED`, `UNK`, or labels `opening` / `ending` / `unknown` (case-insensitive; any other value is a `400`; normalized in mapper) |
 * | `query` | optional search string (theme title or title of its anime); absent = browse |
 * | `year` | optional release year (`music.release_date`), blank = missing |
 * | `yearFrom` / `yearTo` | optional inclusive era range; `yearFrom` ≤ `yearTo` (request edge) |
 * | `provider` | optional csv / repeated store slugs ({@link MUSIC_STREAM_PROVIDERS}) |
 * | `sort` | optional `relevance` / `year` / `title` / `popularity` |
 */
export const musicListFiltersParamsSchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  type: z
    .string()
    .refine(
      (value) =>
        value.trim() === '' ||
        value.trim().toLowerCase() in MUSIC_TYPE_CODE_BY_LABEL,
      { message: 'type must be OP, ED, UNK, opening, ending or unknown' }
    )
    .optional(),
  query: z.string().trim().max(MUSIC_FILTER_TEXT_MAX_LENGTH).optional(),
  year: queryNumber(releaseYearSchema.optional()),
  yearFrom: queryNumber(releaseYearSchema.optional()),
  yearTo: queryNumber(releaseYearSchema.optional()),
  provider: providerParamSchema.optional(),
  sort: z.enum(MUSIC_LIST_SORTS).optional(),
})

/**
 * **Normalized filters** — after {@link mapMusicListFilters}; used by repos and cache keys.
 */
export const musicListFiltersSchema = musicListFiltersParamsSchema.extend({
  type: z.enum(MUSIC_TYPE_CODES).optional(),
  /** Deduplicated, in {@link MUSIC_STREAM_PROVIDERS} order (stable cache keys). */
  provider: z.array(z.enum(MUSIC_STREAM_PROVIDERS)).optional(),
  /** Server-derived artist scope (`/api/people/:id/music`; never a client param). */
  artistIds: z.array(z.number().int().positive()).optional(),
})

/**
 * **Full request schema** for `GET /api/music` (list).
 */
export const musicListRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: musicListFiltersParamsSchema.superRefine((value, context) =>
    refineRange(value, context, 'yearFrom', 'yearTo')
  ),
  body: z.unknown().optional(),
})

/**
 * **Response schema** — paginated cards (total count returned separately by route).
 */
export const musicListResponseSchema = createApiResponseSchema(
  z.array(musicCardSchema)
)
