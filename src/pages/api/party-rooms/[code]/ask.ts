/**
 * `POST /api/party-rooms/:code/ask` — body `{ permission: 'play' | 'skip' }`: tell the
 * room you would like it done (204). Members only; `429` when asked again too soon.
 *
 * @module pages/api/party-rooms/[code]/ask
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withZodValidation } from '@http/with-validation'
import { type PartyAsk, askPartyRequestSchema } from '@party/schemas'
import { partyAskService } from '@party/services/ask'
import { withNoContent } from '@/pages/api/party-rooms/_no-content'

export const POST: APIRoute = withZodValidation(askPartyRequestSchema)(
  withNoContent(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: { params: { code: string }; body: { permission: PartyAsk } }
    }) => {
      const userId = requireAuthSession(locals)
      await partyAskService.ask(
        userId,
        validated.params.code,
        validated.body.permission
      )
    }
  )
)
