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

/**
 * Atomically checks cooldown, increments the hourly counter (repairing a
 * missing expiry), and reserves the code key when allowed.
 * Returns `{ 1, cooldown }` when allowed, or `{ 0, retryAfter }` when blocked.
 */
const RESERVE_SEND_SCRIPT = `
local codeTtl = redis.call('TTL', KEYS[1])
local codeLifetime = tonumber(ARGV[1])
local cooldown = tonumber(ARGV[2])
local maxPerHour = tonumber(ARGV[3])
local hourSeconds = tonumber(ARGV[4])

if codeTtl > 0 then
  local retryAfter = cooldown - (codeLifetime - codeTtl)
  if retryAfter > 0 then
    return { 0, retryAfter }
  end
end

local count = redis.call('INCR', KEYS[2])
local ttl = redis.call('TTL', KEYS[2])
if count == 1 or ttl < 0 then
  redis.call('EXPIRE', KEYS[2], hourSeconds)
  ttl = hourSeconds
end

if count > maxPerHour then
  return { 0, math.max(1, ttl) }
end

redis.call('SET', KEYS[1], '1', 'EX', codeLifetime)
return { 1, cooldown }
`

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
  const [allowed, retryAfter] = await failOpen(
    () =>
      redis.eval(
        RESERVE_SEND_SCRIPT,
        2,
        codeKey(userId),
        countKey(userId),
        EMAIL_CODE_TTL_SECONDS,
        COOLDOWN_SECONDS,
        MAX_PER_HOUR,
        HOUR_SECONDS
      ) as Promise<[number, number]>,
    [1, COOLDOWN_SECONDS] as [number, number]
  )
  if (allowed !== 1) throw new RateLimitedError(Math.max(1, retryAfter))
  return retryAfter
}

/** Forgets the code: it was not delivered, or no longer works. */
export const forgetSentCode = (userId: string) =>
  failOpen(() => redis.del(codeKey(userId)), 0)
