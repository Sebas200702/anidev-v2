/**
 * Music lyrics endpoint.
 *
 * @module pages/api/music/[id]/lyrics
 *
 * **Route:** `GET /api/music/:id/lyrics?cut=<cut_key>`
 *
 * **Authentication:** Public (`/api/music` is allowlisted).
 *
 * Returns the aligned lyrics of the requested cut when the worker has produced
 * them; otherwise the raw lyrics (resolved once, then persisted) and queues the
 * cut for alignment. `lyrics` is `null` when none exist. Lines carry `romaji`
 * (kana only); `translations` holds each stored language aligned by line
 * index.
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 400 | `VALIDATION_ERROR` | `id` is not a positive integer or `cut` is malformed |
 * | 404 | `MUSIC_NOT_FOUND` | The track does not exist |
 *
 * @see {@link musicLyricsService.getLyrics}
 */
import type { APIContext, APIRoute } from 'astro'
import {
  applyPublicCache,
  NO_STORE_CACHE_CONTROL,
  PUBLIC_CACHE_PROFILES,
} from '@http/public-cache'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import {
  getMusicLyricsSchema,
  musicLyricsResponseSchema,
} from '@music/schemas/music-lyrics-schema'
import { musicLyricsService } from '@music/services/music-lyrics'

const lyricsRoute: APIRoute = withZodValidation(getMusicLyricsSchema)(
  withErrorHandling(
    async ({
      validated,
    }: APIContext & {
      validated: {
        params: { id: string }
        query: { cut?: string }
      }
    }) => {
      const result = await musicLyricsService.getLyrics(
        Number(validated.params.id),
        validated.query.cut
      )
      const headers =
        result.cutStatus === 'pending'
          ? new Headers({ 'Cache-Control': NO_STORE_CACHE_CONTROL })
          : undefined
      return { data: result, status: 200, meta: {}, headers }
    },
    { responseSchema: musicLyricsResponseSchema }
  )
)

export const GET: APIRoute = async (context) => {
  const response = await lyricsRoute(context)
  if (response.headers.has('Cache-Control')) return response
  return applyPublicCache(response, PUBLIC_CACHE_PROFILES.LONG)
}
