/**
 * `POST /api/party-rooms/:code/host` — body `{ userId }`: hand the room to another
 * member (204). Host only; the old host stays as a DJ.
 *
 * @module pages/api/party-rooms/[code]/host
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withZodValidation } from '@http/with-validation'
import { transferPartyHostRequestSchema } from '@party/schemas'
import { partyMemberService } from '@party/services/member'
import { withNoContent } from '@/pages/api/party-rooms/_no-content'

export const POST: APIRoute = withZodValidation(transferPartyHostRequestSchema)(
  withNoContent(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: { params: { code: string }; body: { userId: string } }
    }) => {
      const actorId = requireAuthSession(locals)
      await partyMemberService.makeHost(
        actorId,
        validated.params.code,
        validated.body.userId
      )
    }
  )
)
