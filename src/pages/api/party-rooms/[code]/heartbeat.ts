/**
 * `POST /api/party-rooms/:code/heartbeat` — Member heartbeat (204), expected every 25 seconds. 403 for a non-member, 409 for a closed room.
 *
 * @module pages/api/party-rooms/[code]/heartbeat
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
      await partyRoomService.heartbeat(userId, validated.params.code)
    }
  )
)
