/**
 * A few messages per person and room every few seconds.
 *
 * @module domains/party/cache/chat-throttle/store
 * @remarks
 * Fails open: a missed limit costs a burst of messages, nothing more.
 */
import { redis } from '@lib/cache/client'
import { CHAT_MAX_PER_WINDOW, CHAT_WINDOW_SECONDS } from '@party/constants'
import { logger } from '@utils/logger-util'

const COUNT_SCRIPT = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return count
`

export const chatThrottle = {
  /** `true` when the person may send another message now. */
  async take(code: string, userId: string): Promise<boolean> {
    try {
      const count = await redis.eval(
        COUNT_SCRIPT,
        1,
        `party:chat-rate:${code}:${userId}`,
        CHAT_WINDOW_SECONDS
      )
      return Number(count) <= CHAT_MAX_PER_WINDOW
    } catch (error) {
      logger.warn({ err: error }, 'Party chat throttle degraded (fail-open)')
      return true
    }
  },
}
