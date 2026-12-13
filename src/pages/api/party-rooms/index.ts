/**
 * `GET /api/party-rooms` (active public rooms, newest first) and
 * `POST /api/party-rooms` (create, 201; the creator becomes host).
 *
 * @module pages/api/party-rooms
 * @remarks
 * Needs a session. Rooms are addressed by their public `code`; the password of
 * a `password` room is hashed server-side and never returned.
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import {
  createPartyRoomRequestSchema,
  listPartyRoomsRequestSchema,
} from '@party/schemas'
import { partyRoomService } from '@party/services/room'

const privateNoStore = () =>
  new Headers({ 'Cache-Control': 'private, no-store' })

export const GET: APIRoute = withZodValidation(listPartyRoomsRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & { validated: { query: { limit: number } } }) => {
      requireAuthSession(locals)
      const rooms = await partyRoomService.list(validated.query.limit)
      return {
        data: rooms,
        status: 200,
        meta: { count: rooms.length },
        headers: privateNoStore(),
      }
    }
  )
)

export const POST: APIRoute = withZodValidation(createPartyRoomRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: { body: Parameters<typeof partyRoomService.create>[1] }
    }) => {
      const userId = requireAuthSession(locals)
      const room = await partyRoomService.create(userId, validated.body)
      return { data: room, status: 201, meta: {}, headers: privateNoStore() }
    }
  )
)
