/**
 * Zod schemas for the all-catalogs search endpoint (`GET /api/search/all`).
 *
 * @module domains/search/schemas/catalog-search-all-schema
 */
import { z } from 'zod'
import { musicCardSchema } from '@music/schemas/music-card-schema'
import { playlistApiSchema } from '@user/schemas/playlist-schema'
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import { queryText } from '@shared/schemas/query-schema'
import {
  SEARCH_ALL_DEFAULT_LIMIT,
  SEARCH_ALL_MAX_LIMIT,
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
 * **Request query schema** — all-catalogs search parameters.
 *
 * @remarks
 * | Field | Validation |
 * |-------|------------|
 * | `q` | trimmed string, 3–100 chars, no control characters |
 * | `limit` | cards per catalog, `1–10`, default `2` |
 */
export const catalogSearchAllQuerySchema = z.object({
  q: queryText(SEARCH_QUERY_MIN_LENGTH, 100),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(SEARCH_ALL_MAX_LIMIT)
    .default(SEARCH_ALL_DEFAULT_LIMIT),
})

/** **Request schema** for `GET /api/search/all`. */
export const catalogSearchAllRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: catalogSearchAllQuerySchema,
  body: z.unknown().optional(),
})

/** One catalog's group: `error` is `true` when that catalog failed. */
const groupOf = <Type extends string, Card extends z.ZodType>(
  type: Type,
  card: Card
) =>
  z.object({
    type: z.literal(type),
    list: z.array(card),
    total: z.number().int().nonnegative(),
    error: z.boolean(),
  })

/** Every catalog group, discriminated by `type`. */
export const catalogSearchAllGroupSchema = z.discriminatedUnion('type', [
  groupOf('anime', animeSearchCardSchema),
  groupOf('manga', mangaSearchCardSchema),
  groupOf('music', musicCardSchema),
  groupOf('characters', characterSearchCardSchema),
  groupOf('artists', artistSearchCardSchema),
  groupOf('staff', staffSearchCardSchema),
  groupOf('studios', studioSearchCardSchema),
  groupOf('magazines', magazineSearchCardSchema),
])

/** The groups of every catalog, in catalog order. */
export const catalogSearchAllResultSchema = z.array(catalogSearchAllGroupSchema)

/** The published-playlists section (`type: 'playlists'`). */
const playlistsSearchGroupSchema = groupOf('playlists', playlistApiSchema)

/** The catalog groups plus the trailing playlists section. */
export const catalogSearchAllWithPlaylistsResultSchema = z.array(
  z.union([catalogSearchAllGroupSchema, playlistsSearchGroupSchema])
)

/**
 * **Response schema** — the catalog groups plus the playlists section.
 *
 * @see {@link catalogSearchAllWithPlaylistsResultSchema}
 */
export const catalogSearchAllResponseSchema = createApiResponseSchema(
  catalogSearchAllWithPlaylistsResultSchema
)

/** Validated all-catalogs search parameters. */
export type CatalogSearchAllQuery = z.infer<typeof catalogSearchAllQuerySchema>

/** One catalog group of the all-catalogs search. */
export type CatalogSearchAllGroup = z.infer<typeof catalogSearchAllGroupSchema>

/** The published-playlists section of the all-catalogs search. */
export type PlaylistsSearchGroup = z.infer<typeof playlistsSearchGroupSchema>

/** A catalog group or the playlists section. */
export type CatalogSearchAllEntry = CatalogSearchAllGroup | PlaylistsSearchGroup
