/**
 * Batch step of the crowd scene contribution (S29): checks the token and the
 * wanted range, spends the single-use key and enqueues for verification.
 *
 * @module domains/search/services/scene-crowd/batch
 */
import { redis } from '@lib/cache'
import { sceneCoverageRepository } from '@search/repositories/scene-coverage'
import { AuthError } from '@shared/errors/auth-error'
import { ErrorCodes } from '@shared/errors/codes'
import {
  FLAG_TTL_SECONDS,
  IP_QUEUE_MAX,
  IP_QUEUE_WINDOW_SECONDS,
  ipQueueKey,
  pendingKey,
  QUEUE_KEY,
  QUEUE_MAX_LENGTH,
  flagKey,
  usedKey,
} from './constants'
import { RateLimitedError } from '@shared/errors/rate-limited-error'
import { SceneCrowdConflictError, SceneCrowdUnavailableError } from './errors'
import { intersectsAny } from './ranges'
import { getCrowdSecret } from './session'
import { verifyToken } from './token'
import type { CrowdQueueEntry } from './types'
import type { SceneBatchBody } from '@search/schemas/scene-crowd-schema'

const unauthorized = () =>
  new AuthError(ErrorCodes.AUTH_INVALID_TOKEN, 'Invalid contribution token')

/**
 * Accepts a batch into the verification queue.
 *
 * @throws {AuthError} 401: feature off, bad/expired token, IP mismatch, flagged IP
 * @throws {SceneCrowdConflictError} 409: range not wanted, or token already used for it
 */
export const submitBatch = async (
  body: SceneBatchBody,
  ip: string,
  now = Date.now()
): Promise<void> => {
  const secret = getCrowdSecret()
  if (!secret) throw unauthorized()
  const claims = verifyToken(body.token, secret, ip, now)
  if (!claims) throw unauthorized()
  if (await redis.exists(flagKey(claims.ip))) throw unauthorized()

  const { a: animeId, e: episode, s: sourceId } = claims
  const { startMs, endMs, frames } = body
  const [indexed, covered] = await Promise.all([
    sceneCoverageRepository.hasNonCrowdFrames(animeId, episode),
    sceneCoverageRepository.getCovered(animeId, episode),
  ])
  if (indexed || intersectsAny(covered, startMs, endMs)) {
    throw new SceneCrowdConflictError('Range is not wanted')
  }
  const ttl = Math.max(1, Math.ceil((claims.exp - now) / 1000))
  const used = usedKey(claims.n, startMs)
  const pending = pendingKey(animeId, episode, startMs)
  const ipq = ipQueueKey(claims.ip)
  if ((await redis.set(used, '1', 'EX', ttl, 'NX')) === null) {
    throw new SceneCrowdConflictError('Token already used')
  }
  const release = async (decrement: boolean) => {
    await redis.del(used, pending).catch(() => undefined)
    if (decrement) await redis.decr(ipq).catch(() => undefined)
  }
  if ((await redis.set(pending, '1', 'EX', ttl, 'NX')) === null) {
    await release(false)
    throw new SceneCrowdConflictError('Range already pending verification')
  }
  const count = await redis.incr(ipq)
  if (count === 1) await redis.expire(ipq, IP_QUEUE_WINDOW_SECONDS)
  if (count > IP_QUEUE_MAX) {
    const retry = Math.max(1, await redis.ttl(ipq))
    await release(true)
    throw new RateLimitedError(retry)
  }

  const entry: CrowdQueueEntry = {
    animeId,
    episode,
    sourceId,
    startMs,
    endMs,
    frames,
    ipHash: claims.ip,
    receivedAt: now,
  }
  try {
    const results = await redis
      .multi()
      .lpush(QUEUE_KEY, JSON.stringify(entry))
      .ltrim(QUEUE_KEY, 0, QUEUE_MAX_LENGTH - 1)
      .exec()
    if (!results || results.some(([err]) => err)) throw new Error('exec failed')
  } catch {
    await release(true)
    throw new SceneCrowdUnavailableError('Could not queue the batch')
  }
}

/** Flags an IP hash for 24 h (used by the verifier on a rejected batch). */
export const flagIpHash = (ipHash: string): Promise<unknown> =>
  redis.set(flagKey(ipHash), '1', 'EX', FLAG_TTL_SECONDS)
