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
