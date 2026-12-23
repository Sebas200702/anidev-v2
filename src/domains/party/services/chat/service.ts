/**
 * Sending a message to the room.
 *
 * @module domains/party/services/chat/service
 * @remarks
 * The writer's name and picture travel with the message, so it still reads
 * right after they leave. Who may write is asked of the database every time:
 * someone the host just muted is refused at once.
 */
import { randomUUID } from 'node:crypto'
import { chatLogStore } from '@party/cache/chat-log'
import { chatThrottle } from '@party/cache/burst-throttle'
import { CHAT_WINDOW_SECONDS } from '@party/constants'
import { canWrite } from '@party/policies/chat'
import { memberRepository } from '@party/repositories/member'
import type { PartyChatMessage } from '@party/schemas'
import { resolveActiveRoom } from '@party/services/room-access'
import { broadcast } from '@party/services/room-broadcast'
import { authForbidden } from '@shared/errors/auth-errors'
import { RateLimitedError } from '@shared/errors/rate-limited-error'

export const partyChatService = {
  async send(
    userId: string,
    code: string,
    text: string
  ): Promise<PartyChatMessage> {
    const room = await resolveActiveRoom(code)
    const member = await memberRepository.findView(room.id, userId)
    if (!member) throw authForbidden({ reason: 'not_a_member' })
    if (!canWrite(member, room.chatMode)) {
      throw authForbidden({
        reason: room.chatMode === 'off' ? 'chat_off' : 'chat_not_allowed',
      })
    }
    if (!(await chatThrottle.take(code, userId))) {
      throw new RateLimitedError(CHAT_WINDOW_SECONDS)
    }
    const message: PartyChatMessage = {
      id: randomUUID(),
      userId,
      name: member.name,
      avatar: member.avatar,
      text,
      sentAt: Date.now(),
    }
    await chatLogStore.append(code, message)
    await broadcast(code, {
      type: 'chat',
      data: { action: 'message', message },
    })
    return message
  },
}
