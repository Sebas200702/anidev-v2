/**
 * `/api/user/playlists/:playlistId` — `GET` (playlist + ordered tracks as music
 * cards), `PATCH` (name, visibility, description) and `DELETE` (204). Owner-only: another user's
 * playlist answers `404 PLAYLIST_NOT_FOUND`.
 *
 * @module pages/api/user/playlists/[playlistId]
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { requireAuthSession } from '@auth/utils'
import {
  playlistDetailResponseSchema,
  playlistRequestSchema,
  playlistResponseSchema,
  updatePlaylistRequestSchema,
} from '@user/schemas'
import type { PlaylistPatch } from '@user/repositories/playlist'
import { playlistService } from '@user/services'
import { withNoContent } from '@/pages/api/user/playlists/_no-content'

type WithId = { params: { playlistId: number } }
const privateNoStore = () =>
  new Headers({ 'Cache-Control': 'private, no-store' })

export const GET: APIRoute = withZodValidation(playlistRequestSchema)(
  withErrorHandling(
    async ({ locals, validated }: APIContext & { validated: WithId }) => {
      const userId = requireAuthSession(locals)
      const detail = await playlistService.getDetail(
        userId,
        validated.params.playlistId
      )
      return { data: detail, status: 200, meta: {}, headers: privateNoStore() }
    },
    { responseSchema: playlistDetailResponseSchema }
  )
)

export const PATCH: APIRoute = withZodValidation(updatePlaylistRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & { validated: WithId & { body: PlaylistPatch } }) => {
      const userId = requireAuthSession(locals)
      const updated = await playlistService.update(
        userId,
        validated.params.playlistId,
        validated.body
      )
      return { data: updated, status: 200, meta: {}, headers: privateNoStore() }
    },
    { responseSchema: playlistResponseSchema }
  )
)

export const DELETE: APIRoute = withZodValidation(playlistRequestSchema)(
  withNoContent(
    async ({ locals, validated }: APIContext & { validated: WithId }) => {
      const userId = requireAuthSession(locals)
      await playlistService.remove(userId, validated.params.playlistId)
    }
  )
)
