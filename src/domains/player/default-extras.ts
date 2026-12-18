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
