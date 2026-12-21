/**
 * Shared types for the 3-layer image search cascade and proxy pool.
 *
 * @module domains/search/services/image-search/types
 */

/** User-selectable or automatic image search execution mode. */
export type ImageSearchMode = 'auto' | 'trace_moe' | 'animetrace' | 'vision_llm'

/** Layer that produced the final match (or `'none'` when no layer matched). */
export type ImageSearchLayer =
  | 'hash'
  | 'scene'
  | 'trace_moe'
  | 'animetrace'
  | 'vision_llm'
  | 'none'

/** Normalized image payload passed across image search layers. */
export type ImageInput = {
  bytes?: Uint8Array
  mimeType?: string
  url?: string
}

/** Internal proxy state tracked by the rotating proxy pool. */
export type ProxyEntry = {
  url: string
  cooldownUntil: number
  failures: number
}

/** Fetch signature supporting optional per-request proxy routing. */
export type ProxyFetcher = (
  url: string,
  init?: RequestInit,
  proxyUrl?: string
) => Promise<Response>
