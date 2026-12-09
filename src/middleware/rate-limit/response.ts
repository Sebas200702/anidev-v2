/**
 * The `429 RATE_LIMITED` response shared by every rate-limit gate.
 *
 * @module middleware/rate-limit/response
 */

/**
 * Builds the JSON envelope returned when a rate-limit bucket is exhausted.
 *
 * @param retryAfter - Seconds until the bucket resets; floored at `1`
 * @returns `429` response with `Retry-After` and the standard error envelope
 * @example
 * ```typescript
 * if (!result.allowed) return createRateLimitedResponse(result.retryAfter)
 * ```
 */
export const createRateLimitedResponse = (retryAfter: number): Response =>
  new Response(
    JSON.stringify({
      data: null,
      status: 429,
      error: 'Too many requests',
      code: 'RATE_LIMITED',
      meta: {},
    }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': String(retryAfter || 1),
      },
    }
  )
