/**
 * `POST /api/party-rooms/:code/close` — Close the room (204). Host only (403 otherwise); 409 when it is already closed.
 *
 * @module pages/api/party-rooms/[code]/close
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withZodValidation } from '@http/with-validation'
import { partyRoomRequestSchema } from '@party/schemas'
import { partyRoomService } from '@party/services/room'
import { withNoContent } from '@/pages/api/party-rooms/_no-content'

export const POST: APIRoute = withZodValidation(partyRoomRequestSchema)(
  withNoContent(
    async ({
      locals,
      validated,
    }: APIContext & { validated: { params: { code: string } } }) => {
      const userId = requireAuthSession(locals)
      await partyRoomService.close(userId, validated.params.code)
    }
  )
)
