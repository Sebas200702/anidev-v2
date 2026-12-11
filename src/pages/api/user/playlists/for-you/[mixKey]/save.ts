/**
 * `POST /api/user/playlists/for-you/:mixKey/save` — snapshots the mix's
 * current tracks into a new private playlist the caller owns (201). Optional
 * body `{ name }`; the default name is an English plain string derived from
 * the mix. `404` unknown mix, `409 PLAYLIST_LIMIT_EXCEEDED` at the cap, `401`
 * without a session. Saving twice makes two playlists.
 *
 * @module pages/api/user/playlists/for-you/[mixKey]/save
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { requireAuthSession } from '@auth/utils'
import {
  forYouSaveRequestSchema,
  forYouSaveResponseSchema,
} from '@user/schemas'
import { forYouService } from '@user/services'

export const POST: APIRoute = withZodValidation(forYouSaveRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: { params: { mixKey: string }; body?: { name?: string } | null }
    }) => {
      const userId = requireAuthSession(locals)
      const saved = await forYouService.saveMix(
        userId,
        validated.params.mixKey,
        validated.body?.name
      )
      return {
        data: saved,
        status: 201,
        meta: {},
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    },
    { responseSchema: forYouSaveResponseSchema }
  )
)
