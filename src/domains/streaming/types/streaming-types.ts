/**
 * Cross-unit types for the streaming domain.
 *
 * @module domains/streaming/types/streaming-types
 * @remarks
 * Kept flat per the repo convention for pure-type layers. The anidev proxy
 * kind vocabulary maps onto the miruro bundle suffixes (`/pl.m3u8`,
 * `/seg.jpg`, `/sub.vtt`) via {@link module:domains/streaming/constants}.
 */

/**
 * Proxy URL kind carried in rewritten `/api/stream` paths.
 *
 * - `pl` — HLS playlist (master or media): served rewritten, every URI signed.
 * - `seg` — segment, init section or encryption key: streamed through with
 *   Range passthrough.
 * - `vtt` — subtitle/thumbnail-sprite track served as `.jpeg` upstream:
 *   normalized to `text/vtt`.
 */
export type StreamProxyKind = 'pl' | 'seg' | 'vtt'

/** Flat request headers sent upstream (per-host defaults merged with row jsonb). */
export type UpstreamHeaders = Record<string, string>

/** Parsed shape of the catch-all `/api/stream/[...path]` param. */
export interface StreamPathParts {
  /** Serial `episode_source.id` — the stable signed key. */
  sourceId: string
  /** Unix-seconds expiry embedded in the URL. */
  expiry: string
  /** Hex HMAC-SHA256 over `sourceId|expiry`. */
  hmac: string
  /** Rewritten sub-request kind; `null` for the manifest request itself. */
  kind: StreamProxyKind | null
  /** Sealed upstream URL for rewritten sub-requests; `null` for the manifest. */
  blob: string | null
}

/** Signature context inherited by every rewritten playlist URI. */
export interface PlaylistRewriteContext {
  sourceId: string
  expiry: string
  hmac: string
}

/** One upstream fetch target resolved by the orchestration service. */
export interface UpstreamTarget {
  /** Absolute upstream URL (unsealed from the row or a rewritten blob). */
  url: string
  /** Decided fetch behavior for this target. */
  kind: StreamProxyKind
  /** Upstream-host headers (per-host defaults merged with the row jsonb). */
  headers: UpstreamHeaders
  /** Client `Range` header passed through for byte-range serving. */
  range?: string
}
