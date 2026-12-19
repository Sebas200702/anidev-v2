/**
 * HEAD transport for sibling probes.
 *
 * @module domains/streaming/services/variant-probe/head-fetch
 */
import { fetchFollowingSafeRedirects } from '@media/services/media-fetch/redirects'
import { STREAM_USER_AGENT } from '@streaming/constants'
import type { UpstreamHeaders } from '@streaming/types/streaming-types'
import { pinnedFetch } from '@streaming/services/upstream-fetch/pinned-fetch'
import { VARIANT_PROBE_TIMEOUT_MS } from './constants'
import type { HeadFetch } from './types'

/**
 * Builds the HEAD transport for one source: SSRF-safe redirects, the source's
 * upstream headers and one deadline over the whole request.
 *
 * @remarks The deadline also covers the per-hop DNS resolution, which the
 * `AbortSignal` handed to `fetch` alone would not: the call is raced against
 * the signal itself.
 *
 * @param headers - Merged upstream headers of the source's host
 * @returns A {@linkcode HeadFetch}; it rejects on timeout or unsafe hops
 */
export const createHeadFetch =
  (headers: UpstreamHeaders): HeadFetch =>
  (url) => {
    const signal = AbortSignal.timeout(VARIANT_PROBE_TIMEOUT_MS)
    const deadline = new Promise<never>((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), {
        once: true,
      })
    })
    return Promise.race([
      fetchFollowingSafeRedirects(
        url,
        {
          method: 'HEAD',
          headers: { 'User-Agent': STREAM_USER_AGENT, ...headers },
          signal,
        },
        pinnedFetch
      ),
      deadline,
    ])
  }
