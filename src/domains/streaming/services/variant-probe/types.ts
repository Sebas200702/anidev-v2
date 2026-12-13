/**
 * Types for the variant probe service.
 *
 * @module domains/streaming/services/variant-probe/types
 */
import type { SiblingCandidate } from '../../playlist/quality'

/** HEAD request against a candidate URL (injected so tests mock the network). */
export type HeadFetch = (url: string) => Promise<Response>

/** Input of {@linkcode normalizePlaylistQuality}. */
export interface NormalizeQualityInput {
  /** Serial `episode_source.id`, the probe cache key. */
  sourceId: number
  /** Raw upstream playlist body. */
  text: string
  /** Upstream URL of the playlist. */
  baseUrl: string
  /** `episode_source.provider`. */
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
