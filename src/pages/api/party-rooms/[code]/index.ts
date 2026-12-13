/**
 * `GET /api/party-rooms/:code` — public view of a room (no password hash).
 *
 * @module pages/api/party-rooms/[code]
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { partyRoomRequestSchema } from '@party/schemas'
import { partyRoomService } from '@party/services/room'

export const GET: APIRoute = withZodValidation(partyRoomRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & { validated: { params: { code: string } } }) => {
      requireAuthSession(locals)
      const room = await partyRoomService.get(validated.params.code)
      return {
        data: room,
        status: 200,
        meta: {},
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    }
  )
)
