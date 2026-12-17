/**
 * Limits how often a user is sent a code.
 *
 * @module domains/auth/services/email-verification/throttle
 * @remarks
 * Fails open, like the other limits: without Dragonfly the per-IP one is gone
 * too, but verifying an email still works.
 */
import { redis } from '@lib/cache/client'
import { EMAIL_CODE_TTL_SECONDS } from '@lib/auth/server'
import { RateLimitedError } from '@shared/errors/app-error'
import { logger } from '@utils/logger-util'

/** Wait between two codes. */
const COOLDOWN_SECONDS = 60
const MAX_PER_HOUR = 5
const HOUR_SECONDS = 3600

const codeKey = (userId: string) => `auth:email-code:${userId}`
const countKey = (userId: string) => `auth:email-code:count:${userId}`

const failOpen = async <T>(run: () => Promise<T>, fallback: T): Promise<T> => {
  try {
    return await run()
  } catch (error) {
    logger.warn({ err: error }, 'Email code throttle degraded (fail-open)')
    return fallback
  }
}

/** A code that was sent and still works, and when another can be asked for. */
export const readSentCode = async (userId: string) => {
  const ttl = await failOpen(() => redis.ttl(codeKey(userId)), 0)
  const age = EMAIL_CODE_TTL_SECONDS - ttl
  return {
    isSent: ttl > 0,
    retryAfter: ttl > 0 ? Math.max(0, COOLDOWN_SECONDS - age) : 0,
  }
}

/**
 * Takes one of the user's sends.
 *
 * @returns Seconds until the next one
 * @throws {RateLimitedError} Too soon, or too many in the last hour
 */
export const reserveSend = async (userId: string): Promise<number> => {
  const { retryAfter } = await readSentCode(userId)
  if (retryAfter > 0) throw new RateLimitedError(retryAfter)
  const count = await failOpen(async () => {
    const value = await redis.incr(countKey(userId))
    if (value === 1) await redis.expire(countKey(userId), HOUR_SECONDS)
    return value
  }, 0)
  if (count > MAX_PER_HOUR) {
    const ttl = await failOpen(() => redis.ttl(countKey(userId)), HOUR_SECONDS)
    throw new RateLimitedError(Math.max(1, ttl))
  }
  await failOpen(
    () => redis.set(codeKey(userId), '1', 'EX', EMAIL_CODE_TTL_SECONDS),
    null
  )
  return COOLDOWN_SECONDS
}

/** Forgets the code: it was not delivered, or no longer works. */
export const forgetSentCode = (userId: string) =>
  failOpen(() => redis.del(codeKey(userId)), 0)
