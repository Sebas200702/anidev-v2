/**
 * `GET /api/user/playlists/for-you` — the caller's personalized tracks,
 * computed on request (never stored) from their plays and playlists; the
 * popular list when they have no history. Session required (`401`);
 * `private, no-store`.
 *
 * @module pages/api/user/playlists/for-you
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { requireAuthSession } from '@auth/utils'
import { forYouRequestSchema, forYouResponseSchema } from '@user/schemas'
import { forYouService } from '@user/services'

export const GET: APIRoute = withZodValidation(forYouRequestSchema)(
  withErrorHandling(
    async ({ locals }: APIContext) => {
      const userId = requireAuthSession(locals)
      const result = await forYouService.get(userId)
      return {
        data: result,
        status: 200,
        meta: { count: result.tracks.length },
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    },
    { responseSchema: forYouResponseSchema }
  )
)
