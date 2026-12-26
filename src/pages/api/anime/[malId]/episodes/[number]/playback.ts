/**
 * Anime episode playback polling endpoint.
 *
 * @module pages/api/anime/[malId]/episodes/[number]/playback
 *
 * **Route:** `GET /api/anime/:malId/episodes/:number/playback`
 *
 * **Authentication:** Public — nested under the `/api/anime` public prefix.
 *
 * Playback only (`sub`/`dub` sources, subtitles, languages) plus a `pending`
 * flag that stays `true` while slower providers still hydrate sources. The
 * player polls it after the page rendered with the primary source. It uses no
 * metadata cache. An unreleased episode is refused with `403` before any source
 * is searched.
 *
 * @see {@link getAnimeEpisodePlaybackSchema} — request validation schema
 * @see {@link animeEpisodePlaybackResponseSchema} — response validation schema
 * @see {@link animeEpisodesService.getEpisodePlayback} — playback service
 */
import type { APIContext, APIRoute } from 'astro'
import {
  animeEpisodePlaybackResponseSchema,
  getAnimeEpisodePlaybackSchema,
} from '@anime/schemas/anime-episode-schema'
import { animeEpisodesService } from '@anime/services/anime-episodes'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'

type PlaybackContext = APIContext & {
  validated: { params: { malId: number; number: number } }
}

/**
 * Returns the current signed playback of one episode.
 *
 * @remarks
 * **Success — `200 OK`:** `data: { playback, pending }`, with
 * `Cache-Control: no-store` because the stream URLs are signed per request.
 *
 * **Errors**
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 400 | `VALIDATION_ERROR` | `malId` or `number` not an integer |
 * | 403 | `EPISODE_NOT_AIRED` | The episode has not aired yet |
 * | 404 | `ANIME_NOT_FOUND` | No anime exists for `malId` |
 * | 404 | `EPISODE_NOT_FOUND` | The anime has no episode with that number |
 * | 503 | `DB_ERROR` | Database unavailable |
 *
 * @example
 * ```bash
 * curl "http://localhost:4321/api/anime/1/episodes/1/playback"
 * ```
 */
export const GET: APIRoute = withZodValidation(getAnimeEpisodePlaybackSchema)(
  withErrorHandling(
    async ({ validated }: PlaybackContext) => {
      const { malId, number } = validated.params
      const state = await animeEpisodesService.getEpisodePlayback(malId, number)

      return {
        data: state,
        status: 200,
        headers: new Headers({ 'Cache-Control': 'no-store' }),
      }
    },
    { responseSchema: animeEpisodePlaybackResponseSchema }
  )
)
