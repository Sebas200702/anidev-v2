/**
 * Types for the episode source refresher.
 *
 * @module domains/streaming/services/source-refresh/types
 */

/** Episode whose provider sources should be re-resolved. */
export interface SourceRefreshTarget {
  malId: number
  episodeNumber: number
  /** Surrogate `episode.id`; keys the in-flight and cooldown state. */
  episodeId: number
}
