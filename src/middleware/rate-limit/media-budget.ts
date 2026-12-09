/**
 * Strict `/media` budget charged only for expensive work.
 *
 * @module middleware/rate-limit/media-budget
 * @remarks
 * Cache hits are cheap, so the middleware only applies the loose
 * {@link MEDIA_CACHE_HIT_RATE_LIMIT} ceiling to `/media`. The strict
 * {@link MEDIA_RATE_LIMIT} bucket (`rl:media:<ip>`) is spent here, by the
 * route, when a request reaches the origin/optimizer or is rejected as
 * invalid — the traffic scanners generate. Redis errors keep the fail-open
 * contract of {@link enforceRateLimit}.
 */
import type { APIRoute } from 'astro'
import { RateLimitedError } from '@shared/errors/app-error'
import { MEDIA_RATE_LIMIT } from './constants'
import { createRateLimitedResponse } from './response'
import { enforceRateLimit, getClientIp } from './service'

/** Status of a rejected `/media` request that still spends the miss budget. */
const REJECTED_STATUS = 400

/**
 * Spends one unit of the strict miss budget for `ip`.
 *
 * @param ip - Client IP from {@link getClientIp}
 * @throws {RateLimitedError} When the budget is exhausted (carries the TTL)
 * @example
 * ```typescript
 * await optimizeMedia(path, options, {
 *   onCacheMiss: () => chargeMediaMiss(ip),
 * })
 * ```
 */
export const chargeMediaMiss = async (ip: string): Promise<void> => {
  const result = await enforceRateLimit([`rl:media:${ip}`], MEDIA_RATE_LIMIT)
  if (!result.allowed) throw new RateLimitedError(result.retryAfter || 1)
}

/**
 * Wraps a `/media` route so rejected (`400`) requests spend the miss budget.
 *
 * @remarks Runs outside validation, so Zod failures are charged too. Once
 * the budget is exhausted the `400` becomes the shared `429` response.
 * @param handler - The validated media route
 * @returns Route with the same contract plus invalid-request accounting
 */
export const withMediaMissBudget =
  (handler: APIRoute): APIRoute =>
  async (context) => {
    const response = await handler(context)
    if (response.status !== REJECTED_STATUS) return response
    try {
      await chargeMediaMiss(getClientIp(context.request))
    } catch (error) {
      if (!(error instanceof RateLimitedError)) throw error
      return createRateLimitedResponse(error.retryAfterSeconds)
    }
    return response
  }
