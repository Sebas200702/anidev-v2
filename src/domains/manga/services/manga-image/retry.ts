/**
 * Retrying upstream fetch for manga page images.
 *
 * @module domains/manga/services/manga-image/retry
 * @remarks
 * Image CDNs (MangaDex above all) throttle bursts from one IP with 429, and
 * sometimes 404 or a cold-host timeout; asking again a moment later works.
 * Raw network errors and a short list of transient statuses are retried with a
 * growing pause. When a proxy pool is configured, the later attempts leave
 * through a random proxy each, so a throttled server IP does not decide the
 * outcome. Verdicts that will not change (host refused, 401/403, validation)
 * bubble up untouched.
 */
import { BaseError } from '@shared/errors/base-error'
import { streamUpstreamError } from '../../../streaming/errors'
import { fetchUpstreamStream } from '../../../streaming/services/upstream-fetch'
import { penalizeProxy, pickProxy } from './proxy-pool'
import {
  MANGA_IMAGE_FETCH_ATTEMPTS,
  MANGA_IMAGE_PROXY_FROM_ATTEMPT,
  MANGA_IMAGE_PROXY_TIMEOUT_MS,
  MANGA_IMAGE_RETRYABLE_STATUSES,
  MANGA_IMAGE_RETRY_DELAY_MS,
} from './constants'

type Target = Parameters<typeof fetchUpstreamStream>[0]

const pause = (ms: number): Promise<void> =>
  new Promise((done) => setTimeout(done, ms))

const isRetryable = (error: unknown): boolean => {
  if (!(error instanceof BaseError)) return true
  const status = (error.details as { status?: unknown } | undefined)?.status
  return (
    typeof status === 'number' && MANGA_IMAGE_RETRYABLE_STATUSES.has(status)
  )
}

/**
 * Fetches through the configured egress proxy (Bun's native `proxy` option).
 * The host guard already ran on the target, and the proxy resolves the name
 * itself, so no private address of this network is reachable through it.
 */
const fetchViaProxy = async (
  target: Target,
  proxy: string
): Promise<Response> => {
  try {
    const response = await fetch(target.url, {
      headers: target.headers,
      signal: AbortSignal.timeout(MANGA_IMAGE_PROXY_TIMEOUT_MS),
      proxy,
    } as RequestInit)
    if (!response.ok) {
      await response.body?.cancel().catch(() => {})
      throw streamUpstreamError({ url: target.url, status: response.status })
    }
    return response
  } catch (error) {
    penalizeProxy(proxy)
    throw error
  }
}

/** Fetches one image, retrying transient failures; see the module remarks. */
export const fetchImageWithRetry = async (
  target: Target
): Promise<Response> => {
  return attemptFetch(target, 1)
}

/** One attempt; a retryable failure schedules the next one after its pause. */
const attemptFetch = async (
  target: Target,
  attempt: number
): Promise<Response> => {
  if (attempt > 1) await pause(MANGA_IMAGE_RETRY_DELAY_MS * (attempt - 1))
  try {
    const proxy =
      attempt >= MANGA_IMAGE_PROXY_FROM_ATTEMPT ? await pickProxy() : undefined
    return proxy
      ? await fetchViaProxy(target, proxy)
      : await fetchUpstreamStream(target)
  } catch (error) {
    if (!isRetryable(error)) throw error
    if (attempt < MANGA_IMAGE_FETCH_ATTEMPTS) {
      return attemptFetch(target, attempt + 1)
    }
    if (error instanceof BaseError) throw error
    throw streamUpstreamError({ url: target.url }, error)
  }
}
