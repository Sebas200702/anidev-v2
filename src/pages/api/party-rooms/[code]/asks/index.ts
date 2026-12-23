/**
 * `POST /api/party-rooms/:code/asks` — body: a command, as for `/commands`. Asks
 * the people who may do it (201 `{ id }`). `403` when it is blocked for the caller;
 * `429` when they ask too often.
 *
 * @module pages/api/party-rooms/[code]/asks
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { type PartyCommand, askPartyRequestSchema } from '@party/schemas'
import { partyAskService } from '@party/services/ask'

export const POST: APIRoute = withZodValidation(askPartyRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: { params: { code: string }; body: PartyCommand }
    }) => {
      const userId = requireAuthSession(locals)
      const { params, body } = validated
      return {
        data: await partyAskService.ask(userId, params.code, body),
        status: 201,
        meta: {},
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    }
  )
)
