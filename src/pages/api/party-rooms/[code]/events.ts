/**
 * `GET /api/party-rooms/:code/events` — Server-Sent Events stream of the room.
 *
 * @module pages/api/party-rooms/[code]/events
 * @remarks
 * Members only. The first frames are a `members` snapshot and, when stored,
 * the current `playback` state; then live `command`, `playback`, `members`
 * and `closed` events follow. The stream ends after `closed`. Commands are
 * sent with plain `POST`s, not over this channel.
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { createPartyEventStream } from '@party/events'
import { partyRoomRequestSchema } from '@party/schemas'
import { partyRoomService } from '@party/services/room'
import { jsonResponse } from '@shared/http/api-response-serialize-util'
import { createErrorResponse } from '@shared/http/create-api-response-util'
import { withZodValidation } from '@http/with-validation'

export const GET: APIRoute = withZodValidation(partyRoomRequestSchema)(
  async ({
    locals,
    request,
    validated,
  }: APIContext & { validated: { params: { code: string } } }) => {
    try {
      const userId = requireAuthSession(locals)
      const { code } = validated.params
      const { getInitialEvents, isMember } =
        await partyRoomService.authorizeStream(userId, code)
      return createPartyEventStream({
        code,
        signal: request.signal,
        getInitialEvents,
        userId,
        isMember,
      })
    } catch (error) {
      const { payload, headers } = createErrorResponse(error)
      return jsonResponse(payload, headers, payload.status)
    }
  }
)
