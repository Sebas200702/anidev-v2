/**
 * Length of every source of an episode.
 *
 * @module pages/api/anime/[malId]/episodes/[number]/durations
 *
 * **Route:** `GET /api/anime/:malId/episodes/:number/durations`
 *
 * **Authentication:** Session required (`401`) — only rooms use it, and the
 * first call measures the sources upstream.
 *
 * @see {@link animeEpisodesService.getEpisodeDurations}
 */
import type { APIContext, APIRoute } from 'astro'
import { getAnimeEpisodePlaybackSchema } from '@anime/schemas/anime-episode-schema'
import { animeEpisodesService } from '@anime/services/anime-episodes'
import { requireAuthSession } from '@auth/utils'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'

type DurationsContext = APIContext & {
  validated: { params: { malId: number; number: number } }
}

/** `200` with `data: { [sourceId]: seconds }`; unmeasured sources are missing. */
export const GET: APIRoute = withZodValidation(getAnimeEpisodePlaybackSchema)(
  withErrorHandling(async ({ locals, validated }: DurationsContext) => {
    requireAuthSession(locals)
    const { malId, number } = validated.params
    return {
      data: await animeEpisodesService.getEpisodeDurations(malId, number),
      status: 200,
      headers: new Headers({ 'Cache-Control': 'no-store' }),
    }
  })
)
