/**
 * User preferences persisted in `localStorage`.
 *
 * @module domains/player/types/prefs
 */
import type { FilterSettings } from '@player/filters/types'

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

/** Mini-player placement (viewport percentages, 0-100) and card width. */
export interface MiniPrefs {
  x: number
  y: number
  /** Card width in px, between the mini minimum and maximum. */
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
  /** Float the media into the mini-player when its dock scrolls out of view. */
  floatOnScroll: boolean
  video: VideoPrefs
  mini: MiniPrefs
  /** Image enhancement (MEJORA); everything is off by default. */
  enhance: FilterSettings
}
