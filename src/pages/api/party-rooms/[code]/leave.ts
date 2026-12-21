/**
 * `POST /api/party-rooms/:code/leave` — Leave the room (204). If the host leaves, the oldest member becomes host; the last member leaving closes the room.
 *
 * @module pages/api/party-rooms/[code]/leave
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
      await partyRoomService.leave(userId, validated.params.code)
    }
  )
)
