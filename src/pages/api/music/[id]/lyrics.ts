/**
 * Music lyrics endpoint.
 *
 * @module pages/api/music/[id]/lyrics
 *
 * **Route:** `GET /api/music/:id/lyrics?cut=<cut_key>&lang=<es|en>`
 *
 * **Authentication:** Public (`/api/music` is allowlisted).
 *
 * Returns the aligned lyrics of the requested cut when the worker has produced
 * them; otherwise the raw lyrics (resolved once, then persisted) and queues the
 * cut for alignment. `lyrics` is `null` when none exist. Lines carry `romaji`
 * (kana only); `translations` holds each language aligned by line index and
 * `onDemand` lists machine translations a `lang` request can add (empty while
 * `LYRICS_TRANSLATION_URL` is unset).
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 400 | `VALIDATION_ERROR` | `id` is not a positive integer or `cut` is malformed |
 * | 404 | `MUSIC_NOT_FOUND` | The track does not exist |
 *
 * @see {@link musicLyricsService.getLyrics}
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import {
  getMusicLyricsSchema,
  musicLyricsResponseSchema,
} from '@music/schemas/music-lyrics-schema'
import { musicLyricsService } from '@music/services/music-lyrics'

export const GET: APIRoute = withZodValidation(getMusicLyricsSchema)(
  withErrorHandling(
    async ({
      validated,
    }: APIContext & {
      validated: {
        params: { id: string }
        query: { cut?: string; lang?: string }
      }
    }) => {
      const result = await musicLyricsService.getLyrics(
        Number(validated.params.id),
        validated.query.cut,
        validated.query.lang
      )
      return { data: result, status: 200, meta: {} }
    },
    { responseSchema: musicLyricsResponseSchema }
  )
)
