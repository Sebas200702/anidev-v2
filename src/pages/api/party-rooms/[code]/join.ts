/**
 * `POST /api/party-rooms/:code/join` — enter a room; body `{ password? }`.
 * Answers `{ room, role, userId }`. `403` for a wrong password, `404` unknown room,
 * `409` closed room. Joining twice keeps the member's role.
 *
 * @module pages/api/party-rooms/[code]/join
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { joinPartyRoomRequestSchema } from '@party/schemas'
import { partyRoomService } from '@party/services/room'

export const POST: APIRoute = withZodValidation(joinPartyRoomRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: {
        params: { code: string }
        body?: { password?: string } | null
      }
    }) => {
      const userId = requireAuthSession(locals)
      const joined = await partyRoomService.join(
        userId,
        validated.params.code,
        validated.body?.password
      )
      return {
        data: joined,
        status: 200,
        meta: {},
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    }
  )
)
