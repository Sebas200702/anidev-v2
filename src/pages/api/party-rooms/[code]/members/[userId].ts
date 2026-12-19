/**
 * `PATCH /api/party-rooms/:code/members/:userId` — body `{ role: 'dj' | 'listener' }`
 * (204). Host only; the host role itself is never assignable this way.
 *
 * @module pages/api/party-rooms/[code]/members/[userId]
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withZodValidation } from '@http/with-validation'
import { setPartyRoleRequestSchema } from '@party/schemas'
import { partyRoomService } from '@party/services/room'
import { withNoContent } from '@/pages/api/party-rooms/_no-content'

export const PATCH: APIRoute = withZodValidation(setPartyRoleRequestSchema)(
  withNoContent(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: {
        params: { code: string; userId: string }
        body: { role: 'dj' | 'listener' }
      }
    }) => {
      const actorId = requireAuthSession(locals)
      const { code, userId } = validated.params
      await partyRoomService.setRole(actorId, code, userId, validated.body.role)
    }
  )
)
