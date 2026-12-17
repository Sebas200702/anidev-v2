/**
 * Defaults of the preferences added with the preferences page.
 *
 * @module domains/player/default-extras
 */
import type {
  ControlsPrefs,
  KeyAction,
  LanguagePrefs,
  QueuePrefs,
} from './types'

export const DEFAULT_QUEUE_PREFS: QueuePrefs = {
  isCombined: true,
  addAs: 'last',
  isKept: false,
}

export const DEFAULT_LANGUAGE_PREFS: LanguagePrefs = {
  preferred: 'auto',
  fallback: 'auto',
  audio: 'sub',
}

export const DEFAULT_CONTROLS: ControlsPrefs = {
  rate: 1,
  jumpSeconds: 10,
  hideAfterSeconds: 3,
  startVolume: 'last',
  pauseOnHidden: false,
  hasShortcuts: true,
  keys: {},
}

/** Key of each action until the viewer chooses another (`KeyboardEvent.key`). */
export const DEFAULT_KEYS: Record<KeyAction, string> = {
  toggle: 'k',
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
}
