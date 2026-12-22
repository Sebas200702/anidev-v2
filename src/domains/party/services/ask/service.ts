/**
 * "Noa wants to skip": asking for something you may not do yourself.
 *
 * @module domains/party/services/ask/service
 * @remarks
 * An ask is only a notice to the room; nothing is stored. Whoever holds the
 * permission answers by doing it, or ignores it.
 */
import { askThrottle } from '@party/cache/ask-throttle'
import { ASK_COOLDOWN_SECONDS } from '@party/constants'
import type { PartyAsk } from '@party/schemas'
import {
  requireMemberRole,
  resolveActiveRoom,
} from '@party/services/room/access'
import { broadcast } from '@party/services/room/broadcast'
import { RateLimitedError } from '@shared/errors/rate-limited-error'

export const partyAskService = {
  async ask(userId: string, code: string, permission: PartyAsk): Promise<void> {
    const room = await resolveActiveRoom(code)
    await requireMemberRole(room.id, userId)
    if (!(await askThrottle.take(code, userId))) {
      throw new RateLimitedError(ASK_COOLDOWN_SECONDS)
    }
    await broadcast(code, { type: 'ask', data: { userId, permission } })
  },
}
