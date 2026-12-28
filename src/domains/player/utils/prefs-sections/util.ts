/**
 * Resetting one preferences section to its defaults.
 *
 * @module domains/player/utils/prefs-sections/util
 */
import { clientText } from '@shared/i18n/translate/client'
import { DEFAULT_PREFS } from '@player/constants'
import type { PlayerPrefs } from '@player/types'
import type { PrefsSectionId, ShortcutRow } from './constants'

/**
 * Returns `prefs` with the fields of `section` back at their defaults.
 *
 * @remarks
 * Volume and mute are not part of any section (the bar owns them). The
 * shortcut list has no stored state and the reader keeps its own
 * preferences, so those sections return `prefs` unchanged.
 */
export const resetSection = (
  prefs: PlayerPrefs,
  section: PrefsSectionId
): PlayerPrefs => {
  switch (section) {
    case 'playback':
      return {
        ...prefs,
        crossfadeSeconds: DEFAULT_PREFS.crossfadeSeconds,
        floatOnScroll: DEFAULT_PREFS.floatOnScroll,
        video: DEFAULT_PREFS.video,
        mini: {
          ...prefs.mini,
          place: DEFAULT_PREFS.mini.place,
          width: DEFAULT_PREFS.mini.width,
        },
      }
    case 'subtitles':
      return { ...prefs, subtitles: DEFAULT_PREFS.subtitles }
    case 'image':
      return { ...prefs, enhance: DEFAULT_PREFS.enhance }
    default:
      return prefs
  }
}

/** `N` with shift reads `Shift+N`; a letter alone reads in capitals. */
export const formatKey = (key: string): string => {
  if (key === ' ') return clientText('Space')
  if (key.length > 1 || key.toLowerCase() === key.toUpperCase()) return key
  return key === key.toUpperCase()
    ? clientText('Shift+{key}', { key })
    : key.toUpperCase()
}

/** Keys of a row, with the ones the viewer chose. */
export const getRowKeys = (
  { keys, actions = [] }: ShortcutRow,
  chosen: PlayerPrefs['controls']['keys']
): string[] =>
  keys.map((key, index) => {
    const action = actions[index - (keys.length - actions.length)]
    const own = action && chosen[action]
    return own ? formatKey(own) : key
  })
