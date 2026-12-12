/**
 * HEAD transport for sibling probes.
 *
 * @module domains/streaming/services/variant-probe/head-fetch
 */
import { fetchFollowingSafeRedirects } from '@media/services/media-fetch/redirects'
import { STREAM_USER_AGENT } from '../../constants'
import type { UpstreamHeaders } from '../../types/streaming-types'
import { pinnedFetch } from '../upstream-fetch/pinned-fetch'
import { VARIANT_PROBE_TIMEOUT_MS } from './constants'
import type { HeadFetch } from './types'

/**
 * Builds the HEAD transport for one source: SSRF-safe redirects, the source's
 * upstream headers and a short timeout.
 *
 * @param headers - Merged upstream headers of the source's host
 * @returns A {@linkcode HeadFetch}; it rejects on timeout or unsafe hops
 */
export const createHeadFetch =
  (headers: UpstreamHeaders): HeadFetch =>
  (url) =>
    fetchFollowingSafeRedirects(
      url,
      {
        method: 'HEAD',
        headers: { 'User-Agent': STREAM_USER_AGENT, ...headers },
        signal: AbortSignal.timeout(VARIANT_PROBE_TIMEOUT_MS),
      },
      pinnedFetch
    )
