/**
 * `GET /api/user/playlists` (own playlists with track counts) and
 * `POST /api/user/playlists` (create, 201). Owner-only; `409
 * PLAYLIST_LIMIT_EXCEEDED` past the per-user cap.
 *
 * @module pages/api/user/playlists
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { requireAuthSession } from '@auth/utils'
import {
  createPlaylistRequestSchema,
  listPlaylistsRequestSchema,
  playlistListResponseSchema,
  playlistResponseSchema,
} from '@user/schemas'
import type { PlaylistVisibility } from '@user/repositories/playlist'
import { playlistService } from '@user/services'

interface CreatePlaylistBody {
  name: string
  visibility?: PlaylistVisibility
}

const privateNoStore = () =>
  new Headers({ 'Cache-Control': 'private, no-store' })

export const GET: APIRoute = withZodValidation(listPlaylistsRequestSchema)(
  withErrorHandling(
    async ({ locals }: APIContext) => {
      const userId = requireAuthSession(locals)
      const playlists = await playlistService.list(userId)
      return {
        data: playlists,
        status: 200,
        meta: { count: playlists.length },
        headers: privateNoStore(),
      }
    },
    { responseSchema: playlistListResponseSchema }
  )
)

export const POST: APIRoute = withZodValidation(createPlaylistRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & { validated: { body: CreatePlaylistBody } }) => {
      const userId = requireAuthSession(locals)
      const created = await playlistService.create(
        userId,
        validated.body.name,
        ...(validated.body.visibility ? [validated.body.visibility] : [])
      )
      return {
        data: created,
        status: 201,
        meta: {},
        headers: privateNoStore(),
      }
    },
    { responseSchema: playlistResponseSchema }
  )
)
