/**
 * `POST /api/party-rooms/:code/away` — the page is closing (204), sent with
 * `navigator.sendBeacon`. The seat is kept for a moment, in case it was a
 * reload; see `AWAY_GRACE_SECONDS`.
 *
 * @module pages/api/party-rooms/[code]/away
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
      await partyRoomService.away(userId, validated.params.code)
    }
  )
)
