/**
 * Limited, retried upstream requests for streamed media.
 *
 * @module domains/media/services/media-fetch/upstream-request
 * @remarks
 * Ordering per attempt: acquire a host slot → handshake → release the slot in
 * `finally` → (if the status is retryable) wait the backoff **without** a slot
 * → next attempt. The slot never spans the backoff or the body stream.
 */
import { hostLimiter, type HostLimiter } from './host-limiter'
import { RETRYABLE_STATUSES, RETRY_BASE_DELAYS_MS } from './limits'

type Handshake = () => Promise<Response>

/** `base` scaled by a random factor in `[0.75, 1.25)`. */
const withJitter = (base: number): number =>
  Math.round(base * (0.75 + Math.random() * 0.5))

const sleep = (ms: number, signal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason)
    const onAbort = () => {
      clearTimeout(timer)
      reject(signal?.reason)
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', onAbort, { once: true })
  })

/**
 * Runs `handshake` under the per-host limit, retrying transient statuses.
 *
 * @param host - Limiter key (upstream host)
 * @param handshake - Performs one request and resolves on response headers
 * @param signal - Client abort signal: cancels queue waits and backoffs
 * @param limiter - Limiter to use (defaults to the shared one)
 * @returns The first non-retryable response, or the last retryable one once
 * the retries ran out (the caller maps it to an error)
 */
export const requestWithRetry = async (
  host: string,
  handshake: Handshake,
  signal?: AbortSignal,
  limiter: Pick<HostLimiter, 'acquire'> = hostLimiter
): Promise<Response> => {
  for (let attempt = 0; ; attempt++) {
    const release = await limiter.acquire(host, signal)
    let response: Response
    try {
      response = await handshake()
    } finally {
      release()
    }

    const delay = RETRY_BASE_DELAYS_MS[attempt]
    if (!RETRYABLE_STATUSES.has(response.status) || delay === undefined) {
      return response
    }

    await response.body?.cancel().catch(() => {})
    await sleep(withJitter(delay), signal)
  }
}
