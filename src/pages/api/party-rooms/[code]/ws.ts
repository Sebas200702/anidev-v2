/**
 * `GET /api/party-rooms/:code/ws` — WebSocket stream of the room.
 *
 * @module pages/api/party-rooms/[code]/ws
 * @remarks
 * Same feed, same members-only rule and same refusals as `events.ts`, over a
 * Bun-native WebSocket. The Astro pipeline (session, rate limit) runs on the
 * handshake; on success this route hands the socket to the Bun server with
 * `acceptUpgrade`, which upgrades it. Every frame is the JSON of one event.
 * Commands are sent with plain `POST`s, not over this channel. Only the Bun
 * server upgrades: under `astro dev` the handshake is answered with `204` and
 * the client falls back to SSE.
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { createPartyWsAttach } from '@party/events'
import { partyRoomRequestSchema } from '@party/schemas'
import { partyRoomService } from '@party/services/room'
import { acceptUpgrade, refuseBadUpgrade } from '@lib/ws'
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
      const refusal = refuseBadUpgrade(request)
      if (refusal) return refusal
      const userId = requireAuthSession(locals)
      const { code } = validated.params
      const seat = await partyRoomService.authorizeStream(userId, code)
      return acceptUpgrade(createPartyWsAttach({ code, userId, ...seat }))
    } catch (error) {
      const { payload, headers } = createErrorResponse(error)
      return jsonResponse(payload, headers, payload.status)
    }
  }
)
