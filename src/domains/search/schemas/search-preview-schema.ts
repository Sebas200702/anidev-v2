/**
 * Zod schemas for the quick-search preview endpoint
 * (`GET /api/search/preview`).
 *
 * @module domains/search/schemas/search-preview-schema
 * @remarks
 * The list row already carries the basics of a hit; a preview only adds the
 * per-catalog extras the side panel shows (synopsis, cast, top songs…).
 */
import { z } from 'zod'
import { CATALOG_SEARCH_API_TYPES } from '@search/constants'
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import {
  animePreview,
  artistPreview,
  characterPreview,
  magazinePreview,
  mangaPreview,
  musicPreview,
  type songSchema,
  staffPreview,
  studioPreview,
  type workSchema,
} from './search-preview-parts-schema'

/** One preview, discriminated by its catalog `type`. */
export const searchPreviewSchema = z.discriminatedUnion('type', [
  animePreview,
  mangaPreview,
  musicPreview,
  characterPreview,
  artistPreview,
  staffPreview,
  studioPreview,
  magazinePreview,
])

/**
 * **Request query schema** — `type` (any `GET /api/search` catalog) and the
 * record `id` (MAL id; `music.id` / `artist.id` for music and artists).
 */
export const searchPreviewQuerySchema = z.object({
  type: z.enum(CATALOG_SEARCH_API_TYPES),
  id: z.coerce.number().int().positive().max(2_147_483_647),
})

/** **Request schema** for `GET /api/search/preview`. */
export const searchPreviewRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: searchPreviewQuerySchema,
  body: z.unknown().optional(),
})

/** **Response schema** — the preview envelope. */
export const searchPreviewResponseSchema =
  createApiResponseSchema(searchPreviewSchema)

export type SearchPreview = z.infer<typeof searchPreviewSchema>
export type SearchPreviewQuery = z.infer<typeof searchPreviewQuerySchema>
export type SearchPreviewSong = z.infer<typeof songSchema>
export type SearchPreviewWork = z.infer<typeof workSchema>
