/**
 * User preferences persisted in `localStorage`.
 *
 * @module domains/player/types/prefs
 */

/**
 * Preferred video quality: automatic ABR, the highest one available, or a
 * fixed height (never a level index, which changes per source).
 */
export interface QualityPref {
  mode: 'auto' | 'max' | 'fixed'
  /** Used when `mode === 'fixed'`. */
  height: number
}

/** What to do when an episode has saved progress. */
export type ResumePref = 'auto' | 'start' | 'ask'

/** Mini-player snapping behaviour. */
export type MiniSnap = 'corners' | 'edges' | 'free'

/** Mini-player placement, as viewport percentages (0-100). */
export interface MiniPrefs {
  x: number
  y: number
  width: number
  snap: MiniSnap
}

/** Video preferences. */
export interface VideoPrefs {
  quality: QualityPref
  resume: ResumePref
}

/** All persisted player preferences. */
export interface PlayerPrefs {
  /** 0-1. */
  volume: number
  isMuted: boolean
  /** Music crossfade, 0-12 seconds. */
  crossfadeSeconds: number
  video: VideoPrefs
  mini: MiniPrefs
}
