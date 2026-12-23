/**
 * A few asks or messages per person and room every few seconds.
 *
 * @module domains/party/cache/burst-throttle/store
 * @remarks
 * Fails open: a missed limit costs a burst of lines on screen, nothing more.
 */
import { redis } from '@lib/cache/client'
import {
  ASK_MAX_PER_WINDOW,
  ASK_WINDOW_SECONDS,
  CHAT_MAX_PER_WINDOW,
  CHAT_WINDOW_SECONDS,
} from '@party/constants'
import { logger } from '@utils/logger-util'

const COUNT_SCRIPT = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return count
`

const createThrottle = (name: string, max: number, seconds: number) => ({
  /** `true` when the person may go on now. */
  async take(code: string, userId: string): Promise<boolean> {
    try {
      const key = `party:${name}-rate:${code}:${userId}`
      return Number(await redis.eval(COUNT_SCRIPT, 1, key, seconds)) <= max
    } catch (error) {
      logger.warn({ err: error, name }, 'Party throttle degraded (fail-open)')
      return true
    }
  },
})

export const askThrottle = createThrottle(
  'ask',
  ASK_MAX_PER_WINDOW,
  ASK_WINDOW_SECONDS
)

export const chatThrottle = createThrottle(
  'chat',
  CHAT_MAX_PER_WINDOW,
  CHAT_WINDOW_SECONDS
)
