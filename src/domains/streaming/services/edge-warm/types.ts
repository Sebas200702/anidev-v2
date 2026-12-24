/**
 * Types for the edge-warm service.
 *
 * @module domains/streaming/services/edge-warm/types
 */

/** One source to warm at the edge. */
export interface EdgeWarmRequest {
  /** Source ref. */
  sourceId: string
  /** Unix-seconds expiry of the `full` URL (also the cache-key window). */
  expiry: string
  /** Origin-relative signed `full` path to fetch through the public origin. */
  path: string
  /** Marks it only after the CDN proves it holds the file. */
  mustBeCached?: boolean
}
