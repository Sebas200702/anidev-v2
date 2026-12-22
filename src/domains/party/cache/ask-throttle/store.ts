/**
 * One ask per person and room every few seconds.
 *
 * @module domains/party/cache/ask-throttle/store
 * @remarks
 * Fails open: a missed limit costs a repeated notice, nothing more.
 */
import { redis } from '@lib/cache/client'
import { ASK_COOLDOWN_SECONDS } from '@party/constants'
import { logger } from '@utils/logger-util'

export const askThrottle = {
  /** `true` when the person may ask now; starts their cooldown. */
  async take(code: string, userId: string): Promise<boolean> {
    try {
      const reply = await redis.set(
        `party:ask:${code}:${userId}`,
        '1',
        'EX',
        ASK_COOLDOWN_SECONDS,
        'NX'
      )
      return reply === 'OK'
    } catch (error) {
      logger.warn({ err: error }, 'Party ask throttle degraded (fail-open)')
      return true
    }
  },
}
