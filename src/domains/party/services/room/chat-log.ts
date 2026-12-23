/**
 * Brings the earlier messages back when the host turns the chat on again.
 *
 * @module domains/party/services/room/chat-log
 */
import { chatLogStore } from '@party/cache/chat-log'
import { logger } from '@utils/logger-util'
import { broadcast } from '@party/services/room-broadcast'

/** Best-effort: without it people only see what is said from now on. */
export const broadcastChatLog = async (code: string): Promise<void> => {
  try {
    const messages = await chatLogStore.list(code)
    await broadcast(code, {
      type: 'chat',
      data: { action: 'snapshot', messages },
    })
  } catch (error) {
    logger.warn({ err: error, code }, 'Party chat log unavailable')
  }
}
