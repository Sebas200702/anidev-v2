/**
 * Types for the variant probe service.
 *
 * @module domains/streaming/services/variant-probe/types
 */
import type { SiblingCandidate } from '@streaming/playlist/quality'

/** HEAD request against a candidate URL (injected so tests mock the network). */
export type HeadFetch = (url: string) => Promise<Response>

/** Input of {@linkcode normalizePlaylistQuality}. */
export interface NormalizeQualityInput {
  /** Composite source ref, the probe cache key. */
  sourceId: string
  /** Raw upstream playlist body. */
  text: string
  /** Upstream URL of the playlist. */
  baseUrl: string
  /** Provider of the cached playback source. */
  provider: string
  /** Whether other sources offer alternative qualities (case D). */
  hasPeerSources: boolean
  /** HEAD transport used by the probe. */
  headFetch: HeadFetch
}

/** Outcome of probing the predicted siblings. */
export interface ProbeOutcome {
  /** Siblings that answered `200` + `mpegurl`. */
  alive: SiblingCandidate[]
  /**
   * `false` when any candidate threw, timed out or got a transient status, or
   * the host was refused: the outcome must not be cached.
   */
  complete: boolean
}
