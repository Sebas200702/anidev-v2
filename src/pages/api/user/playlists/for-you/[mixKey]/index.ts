/**
 * `GET /api/user/playlists/for-you/:mixKey` — one mix with all its tracks
 * (`{ mix, tracks }`). `404` for a key not in the caller's current set, `401`
 * without a session; `private, no-store`.
 *
 * @module pages/api/user/playlists/for-you/[mixKey]
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { requireAuthSession } from '@auth/utils'
import { forYouMixRequestSchema, forYouMixResponseSchema } from '@user/schemas'
import { forYouService } from '@user/services'

export const GET: APIRoute = withZodValidation(forYouMixRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & { validated: { params: { mixKey: string } } }) => {
      const userId = requireAuthSession(locals)
      const result = await forYouService.getMix(userId, validated.params.mixKey)
      return {
        data: result,
        status: 200,
        meta: { count: result.tracks.length },
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    },
    { responseSchema: forYouMixResponseSchema }
  )
)
