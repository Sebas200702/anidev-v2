/**
 * Types of the trailer metadata lookup.
 *
 * @module domains/player/services/trailer-meta/types
 */

/** What YouTube tells us about a video. */
export interface TrailerMeta {
  title: string
  /** Channel name. */
  author?: string
}
