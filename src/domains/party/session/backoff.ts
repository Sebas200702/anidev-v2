/**
 * Reconnect delay with exponential growth and jitter.
 *
 * @module domains/party/session/backoff
 */

export const BACKOFF_BASE_MS = 1_000
export const BACKOFF_MAX_MS = 30_000

/**
 * "Equal jitter": half of the exponential step is fixed, half is random, so a
 * room full of clients that lost the server together does not come back in a
 * single wave.
 *
 * @param attempt - Zero for the first retry after a successful connection
 * @param random - Source in `[0, 1)`; injectable for tests
 */
export const backoffDelay = (attempt: number, random = Math.random): number => {
  const step = Math.min(BACKOFF_MAX_MS, BACKOFF_BASE_MS * 2 ** attempt)
  return Math.round(step / 2 + (random() * step) / 2)
}
