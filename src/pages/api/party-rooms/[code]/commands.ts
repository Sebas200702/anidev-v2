/**
 * `POST /api/party-rooms/:code/commands` — send a player command to the room.
 *
 * @module pages/api/party-rooms/[code]/commands
 * @remarks
 * Body: `{ id, baseRevision, type, payload? }` with `type` one of `play`,
 * `pause`, `seek`, `rate`, `setCurrent` (need the `controlPlayback` permission)
 * or `queue` (needs `editQueue`). The server stamps its own clock and takes the
 * actor from the session.
 *
 * `200 { revision, isDuplicate }` — a retried `id` answers with the original
 * revision. `409 PARTY_STALE_REVISION` carries `currentRevision` in its details
 * so the client can rebase and resend. `403` without the permission, `409
 * PARTY_ROOM_CLOSED` for a closed room. The sequenced command reaches every
 * member, the sender included, on the room's SSE stream.
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import {
  type PartyCommand,
  submitPartyCommandRequestSchema,
} from '@party/schemas'
import { partyCommandService } from '@party/services/command'

export const POST: APIRoute = withZodValidation(
  submitPartyCommandRequestSchema
)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: { params: { code: string }; body: PartyCommand }
    }) => {
      const userId = requireAuthSession(locals)
      const result = await partyCommandService.submit(
        userId,
        validated.params.code,
        validated.body
      )
      return {
        data: result,
        status: 200,
        meta: {},
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    }
  )
)
