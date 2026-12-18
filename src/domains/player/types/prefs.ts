/**
 * User preferences persisted in `localStorage`.
 *
 * @module domains/player/types/prefs
 */
import type { FilterSettings } from '@player/filters/types'
import type { AudioPrefs } from './audio-prefs'
import type {
  ControlsPrefs,
  LanguagePrefs,
  MiniUsePrefs,
  QueuePrefs,
  SavingPrefs,
} from './extra-prefs'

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

/** What to do at an opening or ending: nothing, offer the button, or skip. */
export type SkipSegmentsPref = 'never' | 'button' | 'auto'

/** Where the mini player sits: a corner, or wherever it was dropped. */
export type MiniPlace =
  | 'bottom-right'
  | 'bottom-left'
  | 'top-right'
  | 'top-left'
  | 'free'

/** Mini-player placement (viewport percentages, 0-100) and card width. */
interface MiniPrefs extends MiniUsePrefs {
  x: number
  y: number
  /** Card width in px, between the mini minimum and maximum. */
  width: number
  place: MiniPlace
}

/** Font of the subtitle overlay. */
export type SubtitleFont = 'body' | 'serif' | 'mono'

/** Text colour of the subtitle overlay (design-token swatches). */
export type SubtitleColor = 'white' | 'yellow' | 'brand' | 'green'

/** Outline of the subtitle text. */
export type SubtitleOutline = 'none' | 'thin' | 'medium' | 'thick'

/** How the text edge is drawn: glyph-following stroke or soft drop shadow. */
export type SubtitleEdge = 'outline' | 'shadow'

/** Colour of the text edge. */
export type SubtitleEdgeColor = 'black' | 'white' | 'brand'

/** How the episode subtitles are drawn (E11). */
export interface SubtitleStyle {
  font: SubtitleFont
  /** Size as a percentage of the base size, 50-200. */
  size: number
  color: SubtitleColor
  /** Background opacity, 0-1. */
  backgroundOpacity: number
  /** Edge width; `none` turns the edge off. */
  outline: SubtitleOutline
  edge: SubtitleEdge
  edgeColor: SubtitleEdgeColor
  /** Vertical position from the bottom edge, 0-100 (slider scale). */
  position: number
}

/** Video preferences. */
interface VideoPrefs {
  quality: QualityPref
  resume: ResumePref
  /** Behaviour at openings, at endings and at recaps. */
  skipSegments: SkipSegmentsPref
  skipEndings: SkipSegmentsPref
  skipRecaps: SkipSegmentsPref
  /** Replaces `quality` on mobile data. */
  mobileQuality: QualityPref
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
  subtitles: SubtitleStyle
  mini: MiniPrefs
  queue: QueuePrefs
  language: LanguagePrefs
  controls: ControlsPrefs
  saving: SavingPrefs
  /** Volumes, normalizer and equalizer, for everything that plays. */
  audio: AudioPrefs
  /** Image enhancement (MEJORA); everything is off by default. */
  enhance: FilterSettings
}
