/**
 * Types of the preview slot.
 *
 * @module domains/player/services/preview/types
 */

/** Where the transient preview is. */
export type PreviewStatus =
  | 'idle'
  | 'loading'
  | 'playing'
  /** The track has no preview. */
  | 'unavailable'
  | 'error'

/** State of the preview slot, read by the preview buttons. */
export interface PreviewState {
  /** Track of the last preview started; kept while `unavailable` or `error`. */
  musicId?: number
  status: PreviewStatus
  /** Seconds played. */
  position: number
  /** Seconds the preview lasts (at most 30). */
  duration: number
}
