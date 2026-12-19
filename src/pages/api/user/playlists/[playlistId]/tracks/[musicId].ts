/**
 * `DELETE /api/user/playlists/:playlistId/tracks/:musicId` — removes a track
 * (204; 404 when the playlist is not the caller's or the track is absent).
 *
 * @module pages/api/user/playlists/[playlistId]/tracks/[musicId]
 */
import type { APIContext, APIRoute } from 'astro'
import { withZodValidation } from '@http/with-validation'
import { requireAuthSession } from '@auth/utils'
import { removePlaylistTrackRequestSchema } from '@user/schemas'
import { playlistService } from '@user/services'
import { withNoContent } from '@/pages/api/user/playlists/_no-content'

export const DELETE: APIRoute = withZodValidation(
  removePlaylistTrackRequestSchema
)(
  withNoContent(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: { params: { playlistId: number; musicId: number } }
    }) => {
      const userId = requireAuthSession(locals)
      await playlistService.removeTrack(
        userId,
        validated.params.playlistId,
        validated.params.musicId
      )
    }
  )
)
