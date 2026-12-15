/**
 * `GET /api/playlists/:playlistId` — public read of a playlist with its
 * ordered tracks. Published and unlisted playlists are readable by anyone;
 * a private one only by its owner, and `404 PLAYLIST_NOT_FOUND` otherwise.
 * Always `Cache-Control: private, no-store`: a playlist turned private (or
 * unlisted, a link-only secret) must stop being served immediately.
 *
 * @module pages/api/playlists/[playlistId]
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import {
  playlistDetailResponseSchema,
  playlistRequestSchema,
} from '@user/schemas'
import { playlistService } from '@user/services'

export const GET: APIRoute = withZodValidation(playlistRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & { validated: { params: { playlistId: number } } }) => {
      const detail = await playlistService.getReadable(
        locals.user?.id,
        validated.params.playlistId
      )
      return {
        data: detail,
        status: 200,
        meta: {},
        // Visibility is owner-mutable and the owner sees private lists here, so
        // nothing may sit in a shared or browser cache after a change.
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    },
    { responseSchema: playlistDetailResponseSchema }
  )
)
