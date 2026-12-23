/**
 * `POST /api/party-rooms/:code/ready` — this member's device has loaded the item
 * `{ uid }` and the room may start it (204). Nothing happens when the room is
 * not waiting for that item.
 *
 * @module pages/api/party-rooms/[code]/ready
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withZodValidation } from '@http/with-validation'
import { readyRequestSchema } from '@party/schemas'
import { partyReadyService } from '@party/services/ready'
import { withNoContent } from '@/pages/api/party-rooms/_no-content'

export const POST: APIRoute = withZodValidation(readyRequestSchema)(
  withNoContent(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: { params: { code: string }; body: { uid: string } }
    }) => {
      const userId = requireAuthSession(locals)
      const { params, body } = validated
      await partyReadyService.markReady(userId, params.code, body.uid)
    }
  )
)
