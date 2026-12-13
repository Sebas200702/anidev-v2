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
  /** Kept for the ring's disabled look; the slot itself never sets it. */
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

/** What a card knows about its track's own audio (all optional). */
export interface PreviewSource {
  /** Same-origin audio URL of the card (`audioUrl`); derived from the id. */
  audioUrl?: string
  /** Track length in seconds, used until the audio reports its own. */
  duration?: number | null
}
