/**
 * Episode skip-times API endpoint.
 *
 * @module pages/api/anime/[malId]/episodes/[number]/skip-times
 *
 * **Route:** `GET /api/anime/:malId/episodes/:number/skip-times?duration=<s>`
 *
 * **Authentication:** Public — nested under the `/api/anime` public prefix.
 *
 * Returns the opening/ending/recap ranges that match the video being played.
 * `duration` is the real video length in seconds (read from the media element):
 * the catalog duration is rounded metadata and picks the wrong release cut.
 *
 * @see {@link getEpisodeSkipTimesSchema} — request validation schema
 * @see {@link skipTimesService.getSegments} — AniSkip lookup service
 */
import type { APIContext, APIRoute } from 'astro'
import {
  episodeSkipTimesResponseSchema,
  getEpisodeSkipTimesSchema,
} from '@anime/schemas/skip-times-schema'
import { skipTimesService } from '@anime/services/skip-times'
import { withPublicCache } from '@http/public-cache'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'

type SkipTimesContext = APIContext & {
  validated: {
    params: { malId: number; number: number }
    query: { duration: number }
  }
}

/**
 * Returns skip segments for one episode, or an empty list when AniSkip has
 * none (or is unreachable).
 *
 * @remarks
 * **Success — `200 OK`:** `data: { segments: SkipSegment[] }`.
 *
 * **Errors:** `400 VALIDATION_ERROR` when a param or `duration` is invalid.
 *
 * @example
 * ```bash
 * curl "http://localhost:4321/api/anime/52991/episodes/1/skip-times?duration=1559.9"
 * ```
 */
export const GET: APIRoute = withPublicCache('LONG')(
  withZodValidation(getEpisodeSkipTimesSchema)(
    withErrorHandling(
      async ({ validated }: SkipTimesContext) => {
        const { malId, number } = validated.params
        const segments = await skipTimesService.getSegments(
          malId,
          number,
          validated.query.duration
        )
        return { data: { segments }, status: 200 }
      },
      { responseSchema: episodeSkipTimesResponseSchema }
    )
  )
)
