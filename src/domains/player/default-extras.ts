/**
 * Defaults of the preferences added with the preferences page.
 *
 * @module domains/player/default-extras
 */
import {
  DEFAULT_FALLBACK_LANGUAGE,
  DEFAULT_PREFERRED_LANGUAGE,
} from '@settings/utils/languages'
import type {
  AudioPrefs,
  ControlsPrefs,
  KeyAction,
  LanguagePrefs,
  QueuePrefs,
  SavingPrefs,
} from './types'

export const DEFAULT_QUEUE_PREFS: QueuePrefs = {
  isCombined: true,
  addAs: 'last',
  keep: 'device',
  onPlay: 'keep',
  allowRepeats: false,
  autoNext: ['episode', 'manga', 'music'],
  waitSeconds: 5,
  stillThereAfter: 3,
  onEnd: 'similar',
}

export const DEFAULT_SAVING: SavingPrefs = {
  songs: 'high',
  manga: 'light',
  isEnhancePaused: true,
  isSleepAllowed: false,
}

export const DEFAULT_LANGUAGE_PREFS: LanguagePrefs = {
  preferred: DEFAULT_PREFERRED_LANGUAGE,
  fallback: DEFAULT_FALLBACK_LANGUAGE,
  audio: 'sub',
}

export const DEFAULT_CONTROLS: ControlsPrefs = {
  rate: 1,
  jumpSeconds: 10,
  hideAfterSeconds: 3,
  startVolume: 'last',
  onTabChange: 'play',
  isHoldFast: true,
  isFullscreenStart: false,
  isRemembered: true,
  hasShortcuts: true,
  keys: {},
}

/** Key of each action until the viewer chooses another (`KeyboardEvent.key`). */
export const DEFAULT_KEYS: Record<KeyAction, string> = {
  toggle: ' ',
  back: 'j',
  forward: 'l',
  next: 'n',
  previous: 'N',
  skip: 's',
  subtitles: 'c',
  mute: 'm',
  fullscreen: 'f',
  pip: 'p',
  slower: '<',
  faster: '>',
  /** Opens the quick search; the search box handles it, not the player. */
  search: '/',
}

const FLAT_BANDS = {
  f31: 0,
  f62: 0,
  f125: 0,
  f250: 0,
  f500: 0,
  f1k: 0,
  f2k: 0,
  f4k: 0,
  f8k: 0,
  f16k: 0,
}

export const DEFAULT_AUDIO: AudioPrefs = {
  volume: { general: 100, music: 100, anime: 100, trailer: 100 },
  normalize: true,
  profile: 'flat',
  preamp: 0,
  bands: FLAT_BANDS,
  custom: FLAT_BANDS,
  isNightMode: false,
  isDialogueBoost: false,
  balance: 0,
  isMono: false,
}
