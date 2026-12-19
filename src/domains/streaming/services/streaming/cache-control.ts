/**
 * `Cache-Control` policy for proxied stream responses.
 *
 * @module domains/streaming/services/streaming/cache-control
 */
import {
  STREAM_MEDIA_CACHE_CONTROL,
  STREAM_NO_STORE_CACHE_CONTROL,
  STREAM_PLAYLIST_CACHE_CONTROL,
} from '@streaming/constants'

/** What a proxied body is, as far as the edge cache is concerned. */
export type StreamCacheClass = 'media' | 'playlist'

/**
 * Picks the `Cache-Control` for a proxied response.
 *
 * @remarks Only a full `200` is publicly cacheable. A `206` stays `no-store`:
 * the edge requests the whole object from origin and serves ranges itself, so
 * a public partial could be cached as if it were complete. Signed URLs are
 * identical for every viewer inside one expiry window, which is what lets the
 * edge share one cached object between them.
 *
 * @param status - Upstream HTTP status the response mirrors
 * @param cacheClass - `media` (immutable bytes) or `playlist` (short TTL)
 */
export const cacheControlFor = (
  status: number,
  cacheClass: StreamCacheClass
): string => {
  if (status !== 200) return STREAM_NO_STORE_CACHE_CONTROL
  return cacheClass === 'playlist'
    ? STREAM_PLAYLIST_CACHE_CONTROL
    : STREAM_MEDIA_CACHE_CONTROL
}
