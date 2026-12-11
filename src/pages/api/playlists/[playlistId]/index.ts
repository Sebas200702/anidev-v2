/**
 * `GET /api/playlists/:playlistId` — public read of a playlist with its
 * ordered tracks. Published and unlisted playlists are readable by anyone;
 * a private one only by its owner, and `404 PLAYLIST_NOT_FOUND` otherwise.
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
      const cacheControl =
        detail.visibility === 'private'
          ? 'private, no-store'
          : 'public, max-age=30'
      return {
        data: detail,
        status: 200,
        meta: {},
        headers: new Headers({ 'Cache-Control': cacheControl }),
      }
    },
    { responseSchema: playlistDetailResponseSchema }
  )
)
