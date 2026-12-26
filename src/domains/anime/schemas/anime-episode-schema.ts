/**
 * Zod schemas for the anime episode catalog API.
 *
 * @module domains/anime/schemas/anime-episode-schema
 * @remarks
 * List items omit `synopsis` to keep pages small; the detail payload carries it.
 * `duration` and `aired` are the source text, unparsed.
 *
 * @see {@link animeEpisodesService}
 */
import { z } from 'zod'
import {
  EPISODE_MAX_PAGE,
  EPISODE_PAGE_DEFAULT_LIMIT,
  EPISODE_PAGE_MAX_LIMIT,
} from '@anime/constants'
import { mediaUrlSchema } from '@media/schemas'
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import { INT32_MAX, INT32_MIN } from '@shared/schemas/constants'
import { int32IdSchema, queryNumber } from '@shared/schemas/query-schema'

import { animeEpisodePlaybackSchema } from './anime-episode-playback-schema'

export * from './anime-episode-playback-schema'

const malIdSchema = int32IdSchema

/**
 * Validates one episode in a list page.
 *
 * @remarks
 * `id` is the `episode.id` surrogate key used by watch progress. `imageUrl` is
 * the `/media/episode/{id}/thumbnail` route, which serves the placeholder until
 * the pipeline stores a thumbnail.
 */
export const animeEpisodeItemSchema = z.object({
  id: z.number().int(),
  number: z.number().int(),
  title: z.string(),
  duration: z.string().nullable(),
  aired: z.string().nullable(),
  imageUrl: mediaUrlSchema,
  altImageText: z.string(),
  /** `null` = no restriction; compare `airsAt` with now, never cached flags. */
  release: z
    .object({
      airsAt: z.string().nullable(),
      isEstimated: z.boolean(),
      isDayKnown: z.boolean(),
    })
    .nullable(),
})

/**
 * Validates a single episode with its synopsis and per-request signed playback.
 */
export const animeEpisodeDetailSchema = animeEpisodeItemSchema.extend({
  synopsis: z.string().nullable(),
  playback: animeEpisodePlaybackSchema,
  /** `true` while slower providers still hydrate sources; the player polls. */
  playbackPending: z.boolean().default(false),
})

/**
 * Validates the playback-only payload of the polling endpoint.
 */
export const animeEpisodePlaybackStateSchema = z.object({
  playback: animeEpisodePlaybackSchema,
  pending: z.boolean(),
})

/**
 * **Request schema** for `GET /api/anime/:malId/episodes`.
 *
 * @remarks `page` 1–{@link EPISODE_MAX_PAGE}, `limit` 1–{@link EPISODE_PAGE_MAX_LIMIT}.
 */
export const getAnimeEpisodesSchema = z.object({
  params: z.object({ malId: malIdSchema }),
  query: z
    .object({
      page: queryNumber(
        z.coerce.number().int().min(1).max(EPISODE_MAX_PAGE).default(1)
      ),
      limit: queryNumber(
        z.coerce
          .number()
          .int()
          .min(1)
          .max(EPISODE_PAGE_MAX_LIMIT)
          .default(EPISODE_PAGE_DEFAULT_LIMIT)
      ),
    })
    .optional()
    .default({ page: 1, limit: EPISODE_PAGE_DEFAULT_LIMIT }),
  body: z.unknown().optional(),
})

const refreshQuerySchema = z
  .enum(['1', 'true', '0', 'false'])
  .optional()
  .transform((value) => value === '1' || value === 'true')

const episodeParamsSchema = z.object({
  malId: malIdSchema,
  // Source data holds sentinel numbers (e.g. -1); every stored row stays addressable.
  number: z.coerce.number().int().min(INT32_MIN).max(INT32_MAX),
})

/**
 * **Request schema** for `GET /api/anime/:malId/episodes/:number/playback`.
 */
export const getAnimeEpisodePlaybackSchema = z.object({
  params: episodeParamsSchema,
  body: z.unknown().optional(),
})

/**
 * **Request schema** for `GET /api/anime/:malId/episodes/:number`.
 */
export const getAnimeEpisodeSchema = z.object({
  params: episodeParamsSchema,
  query: z
    .object({
      refresh: refreshQuerySchema,
    })
    .optional()
    .default({ refresh: false }),
  body: z.unknown().optional(),
})

/**
 * **Response schema** — episode page in the API envelope.
 */
export const animeEpisodesResponseSchema = createApiResponseSchema(
  z.array(animeEpisodeItemSchema)
)

/**
 * **Response schema** — playback state of one episode in the API envelope.
 */
export const animeEpisodePlaybackResponseSchema = createApiResponseSchema(
  animeEpisodePlaybackStateSchema
)

/**
 * **Response schema** — single episode in the API envelope.
 */
export const animeEpisodeResponseSchema = createApiResponseSchema(
  animeEpisodeDetailSchema
)
