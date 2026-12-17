/**
 * Preferences of the queue, the mini player and the language.
 *
 * @module domains/player/types/extra-prefs
 */
import type { MediaItem } from './media-item'

/** Kinds that can use the mini player. */
export type MiniKind = Exclude<MediaItem['kind'], 'trailer'>

/** Whether and when the mini player is used. */
export interface MiniUsePrefs {
  isEnabled: boolean
  kinds: MiniKind[]
  /** Without it, what happens when the viewer leaves the player page. */
  onLeave: 'stop' | 'sound'
}

export interface QueuePrefs {
  /** One queue for everything; otherwise each kind keeps its own. */
  isCombined: boolean
  /** Where "Add to queue" puts an item. */
  addAs: 'next' | 'last'
  /** The queue is still there after the browser closes. */
  isKept: boolean
}

export interface LanguagePrefs {
  /** BCP-47 tag, or `auto` for the languages of the browser. */
  preferred: string
  fallback: string
  /** What an episode starts with when it has both. */
  audio: 'sub' | 'dub'
}

/** Actions of the keyboard whose key can be chosen. */
export type KeyAction =
  | 'toggle'
  | 'back'
  | 'forward'
  | 'next'
  | 'previous'
  | 'skip'
  | 'subtitles'
  | 'mute'
  | 'fullscreen'
  | 'pip'
  | 'slower'
  | 'faster'

/** Controls shared by episodes, songs and trailers. */
export interface ControlsPrefs {
  /** Speed an episode starts with. */
  rate: number
  /** Seconds of a jump. */
  jumpSeconds: number
  /** Idle time before the fullscreen controls hide; 0 keeps them. */
  hideAfterSeconds: number
  /** `last`, or the volume (0-1) of each visit. */
  startVolume: 'last' | number
  pauseOnHidden: boolean
  hasShortcuts: boolean
  /** Keys the viewer changed, by action. */
  keys: Partial<Record<KeyAction, string>>
}
