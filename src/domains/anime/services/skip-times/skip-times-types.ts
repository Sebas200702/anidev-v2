/**
 * Types for episode skip segments (opening, ending, recap).
 *
 * @module anime/services/skip-times/types
 */

/** Skippable segment kind exposed to the player. */
export type SkipSegmentKind = 'Opening' | 'Ending' | 'Recap'

/** One skippable time range, in seconds from the start of the video. */
export interface SkipSegment {
  readonly kind: SkipSegmentKind
  readonly startSeconds: number
  readonly endSeconds: number
}

/** One result of the AniSkip v2 `skip-times` endpoint (fields used here). */
export interface AniSkipResult {
  readonly skipType: string
  readonly interval: { readonly startTime: number; readonly endTime: number }
  readonly episodeLength: number
}

/** AniSkip v2 `skip-times` response (fields used here). */
export interface AniSkipResponse {
  readonly found: boolean
  readonly results?: readonly AniSkipResult[]
}
