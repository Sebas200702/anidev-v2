/**
 * Preferences of the queue, the mini player, the language, the controls and
 * the saving of data and battery.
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
  /** What happens when the viewer leaves the player page without it. */
  onLeave: 'stop' | 'sound'
}

/** How long the queue lasts: the tab, this device or every device. */
export type QueueKeep = 'session' | 'device' | 'account'

/** What playing something that is not in the queue does to the queue. */
export type QueueOnPlay = 'keep' | 'replace' | 'ask'

/** What happens when the last item of the queue ends. */
export type QueueOnEnd = 'stop' | 'restart' | 'next' | 'similar' | 'exit'

/** Kinds that go on to the next item by themselves. */
export type AutoNextKind = 'episode' | 'manga' | 'music'

export interface QueuePrefs {
  /** One queue for everything; otherwise each kind keeps its own. */
  isCombined: boolean
  /** Where "Add to queue" puts an item. */
  addAs: 'next' | 'last'
  /** How long the queue lasts. */
  keep: QueueKeep
  /** What playing something else does to the queue. */
  onPlay: QueueOnPlay
  /** The same title can be in the queue more than once. */
  allowRepeats: boolean
  /** Kinds that go on to the next item by themselves. */
  autoNext: AutoNextKind[]
  /** Seconds before the next episode starts by itself, 0-15. */
  waitSeconds: number
  /** Episodes in a row before asking if the viewer is still there; 0 never. */
  stillThereAfter: number
  /** What happens when nothing is left. */
  onEnd: QueueOnEnd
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
  | 'search'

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
  /** What the player does when the viewer changes tabs. */
  onTabChange: 'play' | 'pause' | 'float'
  /** Press and hold on the video plays at double speed. */
  isHoldFast: boolean
  /** Start playing in full screen. */
  isFullscreenStart: boolean
  /** Remember language, server, speed and layout for each title. */
  isRemembered: boolean
  hasShortcuts: boolean
  /** Keys the viewer changed, by action. */
  keys: Partial<Record<KeyAction, string>>
}

/** What changes on mobile data and on battery. */
export interface SavingPrefs {
  /** Audio of songs on mobile data. */
  songs: 'high' | 'light'
  /** Size of manga pages on mobile data. */
  manga: 'original' | 'light'
  /** Pause the image enhancement on battery. */
  isEnhancePaused: boolean
  /** Let the screen sleep while reading. */
  isSleepAllowed: boolean
}
