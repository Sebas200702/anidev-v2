/**
 * Wrong-password throttle for joining password rooms.
 *
 * @module domains/party/cache/join-throttle/store
 * @remarks
 * Two fixed-window counters per room: one per user (`registerAttempt`, bumped
 * atomically *before* the password is checked so parallel guesses cannot all
 * slip under the cap, and cleared on success) and one for the whole room
 * (`recordRoomFailure`, wrong guesses only) that bounds guessing from many
 * accounts. The room cap never blocks a user with no earlier failure. Redis errors fail open, like the auth credential throttle.
 */
import { redis } from '@lib/cache/client'
import { logger } from '@utils/logger-util'
import {
  JOIN_FAILURE_WINDOW_SECONDS,
  JOIN_MAX_FAILURES_PER_ROOM,
  JOIN_MAX_FAILURES_PER_USER,
} from '@party/constants'

export interface JoinThrottleResult {
  blocked: boolean
  retryAfter: number
}

export interface JoinAttemptResult extends JoinThrottleResult {
  /** Attempts since the user's last success, this one included. */
  attempts: number
}

const OPEN: JoinThrottleResult = { blocked: false, retryAfter: 0 }

const INCREMENT_SCRIPT = `
local count = redis.call('INCR', KEYS[1])
local ttl = redis.call('TTL', KEYS[1])
if count == 1 or ttl < 0 then
  redis.call('EXPIRE', KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end
return { count, ttl }
`

const userKey = (code: string, userId: string) =>
  `party:join-fail:user:${code}:${userId}`
const roomKey = (code: string) => `party:join-fail:room:${code}`

const increment = async (key: string): Promise<[number, number]> =>
  (await redis.eval(INCREMENT_SCRIPT, 1, key, JOIN_FAILURE_WINDOW_SECONDS)) as [
    number,
    number,
  ]

const failOpen = (error: unknown): JoinThrottleResult => {
  logger.warn({ err: error }, 'Party join throttle degraded (fail-open)')
  return OPEN
}

export const joinThrottle = {
  /** True while the room itself is locked after too many wrong guesses. */
  async checkRoom(code: string): Promise<JoinThrottleResult> {
    try {
      const count = Number((await redis.get(roomKey(code))) ?? 0)
      if (count < JOIN_MAX_FAILURES_PER_ROOM) return OPEN
      const ttl = await redis.ttl(roomKey(code))
      return { blocked: true, retryAfter: ttl > 0 ? ttl : 1 }
    } catch (error) {
      return failOpen(error)
    }
  },

  /** Counts one password attempt of `userId`; blocked past the per-user cap. */
  async registerAttempt(
    code: string,
    userId: string
  ): Promise<JoinAttemptResult> {
    try {
      const [count, ttl] = await increment(userKey(code, userId))
      if (count <= JOIN_MAX_FAILURES_PER_USER) {
        return { ...OPEN, attempts: count }
      }
      return { blocked: true, retryAfter: ttl > 0 ? ttl : 1, attempts: count }
    } catch (error) {
      return { ...failOpen(error), attempts: 1 }
    }
  },

  /** Counts one wrong guess against the room-wide cap. */
  async recordRoomFailure(code: string): Promise<void> {
    try {
      await increment(roomKey(code))
    } catch (error) {
      failOpen(error)
    }
  },

  /** Forgets the user's attempts after a correct password. */
  async reset(code: string, userId: string): Promise<void> {
    try {
      await redis.del(userKey(code, userId))
    } catch (error) {
      failOpen(error)
    }
  },
}
