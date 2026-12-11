/**
 * `/api/user/playlists/:playlistId/tracks` — `POST` appends a track (201; 409
 * when already present or the playlist is full; 404 when the music is
 * missing) and `PUT` reorders (body must be a permutation of the current
 * tracks, else 400 `PLAYLIST_REORDER_INVALID`).
 *
 * @module pages/api/user/playlists/[playlistId]/tracks
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { requireAuthSession } from '@auth/utils'
import {
  addPlaylistTrackRequestSchema,
  playlistReorderResponseSchema,
  playlistTrackAddedResponseSchema,
  reorderPlaylistTracksRequestSchema,
} from '@user/schemas'
import { playlistService } from '@user/services'

type WithId = { params: { playlistId: number } }
const privateNoStore = () =>
  new Headers({ 'Cache-Control': 'private, no-store' })

export const POST: APIRoute = withZodValidation(addPlaylistTrackRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & { validated: WithId & { body: { musicId: number } } }) => {
      const userId = requireAuthSession(locals)
      const added = await playlistService.addTrack(
        userId,
        validated.params.playlistId,
        validated.body.musicId
      )
      return { data: added, status: 201, meta: {}, headers: privateNoStore() }
    },
    { responseSchema: playlistTrackAddedResponseSchema }
  )
)

export const PUT: APIRoute = withZodValidation(
  reorderPlaylistTracksRequestSchema
)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: WithId & { body: { musicIds: number[] } }
    }) => {
      const userId = requireAuthSession(locals)
      const reordered = await playlistService.reorder(
        userId,
        validated.params.playlistId,
        validated.body.musicIds
      )
      return {
        data: reordered,
        status: 200,
        meta: {},
        headers: privateNoStore(),
      }
    },
    { responseSchema: playlistReorderResponseSchema }
  )
)
