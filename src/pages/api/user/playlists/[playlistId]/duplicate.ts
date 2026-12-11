/**
 * `POST /api/user/playlists/:playlistId/duplicate` — saves a copy of a
 * published (or own) playlist as a new private playlist of the caller (201).
 * Body is optional: `{ name }`. 404 when the source is someone else's private
 * playlist; 409 at the per-user playlist cap.
 *
 * @module pages/api/user/playlists/[playlistId]/duplicate
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { requireAuthSession } from '@auth/utils'
import {
  duplicatePlaylistRequestSchema,
  playlistResponseSchema,
} from '@user/schemas'
import { playlistService } from '@user/services'

export const POST: APIRoute = withZodValidation(duplicatePlaylistRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: {
        params: { playlistId: number }
        body?: { name?: string } | null
      }
    }) => {
      const userId = requireAuthSession(locals)
      const copy = await playlistService.duplicate(
        userId,
        validated.params.playlistId,
        validated.body?.name
      )
      return {
        data: copy,
        status: 201,
        meta: {},
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    },
    { responseSchema: playlistResponseSchema }
  )
)
