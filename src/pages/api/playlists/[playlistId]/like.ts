/**
 * `PUT` / `DELETE /api/playlists/:playlistId/like` — like or unlike a
 * playlist. Session required (the `/api/playlists` prefix is public for
 * reads, so the handlers enforce it); idempotent. Like answers `404` for a
 * private playlist.
 *
 * @module pages/api/playlists/[playlistId]/like
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { requireAuthSession } from '@auth/utils'
import {
  playlistLikeResponseSchema,
  playlistRequestSchema,
} from '@user/schemas'
import { playlistService } from '@user/services'

type WithId = { validated: { params: { playlistId: number } } }
const noStore = () => new Headers({ 'Cache-Control': 'private, no-store' })

export const PUT: APIRoute = withZodValidation(playlistRequestSchema)(
  withErrorHandling(
    async ({ locals, validated }: APIContext & WithId) => {
      const userId = requireAuthSession(locals)
      const data = await playlistService.like(
        userId,
        validated.params.playlistId
      )
      return { data, status: 200, meta: {}, headers: noStore() }
    },
    { responseSchema: playlistLikeResponseSchema }
  )
)

export const DELETE: APIRoute = withZodValidation(playlistRequestSchema)(
  withErrorHandling(
    async ({ locals, validated }: APIContext & WithId) => {
      const userId = requireAuthSession(locals)
      const data = await playlistService.unlike(
        userId,
        validated.params.playlistId
      )
      return { data, status: 200, meta: {}, headers: noStore() }
    },
    { responseSchema: playlistLikeResponseSchema }
  )
)
