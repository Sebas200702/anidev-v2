/**
 * Zod schemas for anime staff API payloads.
 *
 * @module domains/anime/schemas/anime-staff-schema
 */
import { int32IdSchema } from '@shared/schemas/query-schema'
import { z } from 'zod'
import { mediaUrlSchema } from '@media/schemas'
import { createApiResponseSchema } from '@shared/schemas/api-schema'

/**
 * Validates a person record shared by staff and voice actor payloads.
 *
 * @remarks
 * - `malId` — staff/person MAL ID
 * - `url` — `z.url()` profile link (external MAL URL)
 * - `imageUrl` — nullable poster: absolute CDN URL or origin-relative
 *   `/media/...` path ({@link mediaUrlSchema})
 */
export const personSchema = z.object({
  malId: z.number(),
  url: z.url(),
  name: z.string(),
  imageUrl: mediaUrlSchema.nullable(),
})

/**
 * Validates a staff member and their credited positions on an anime.
 *
 * @remarks
 * `positions` — split role strings from `anime_staff.role` (see {@link mapAnimeStaff})
 */
export const animeStaffSchema = z.object({
  person: personSchema,
  positions: z.array(z.string()),
})

/**
 * **Request schema** for `GET /api/anime/:malId/staff`.
 */
export const getAnimeStaffSchema = z.object({
  params: z.object({
    malId: int32IdSchema,
  }),
  query: z.object({}).optional().default({}),
  body: z.unknown().optional(),
})

/**
 * **Response schema** — `AnimeStaff[]` in API envelope.
 */
export const animeStaffResponseSchema = createApiResponseSchema(
  z.array(animeStaffSchema)
)
