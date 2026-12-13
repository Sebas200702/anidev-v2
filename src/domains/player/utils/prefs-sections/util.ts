/**
 * Resetting one preferences section to its defaults.
 *
 * @module domains/player/utils/prefs-sections/util
 */
import { DEFAULT_PREFS } from '@player/constants'
import type { PlayerPrefs } from '@player/types'
import type { PrefsSectionId } from './constants'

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
        previewOnHover: DEFAULT_PREFS.previewOnHover,
        video: DEFAULT_PREFS.video,
        mini: {
          ...prefs.mini,
          snap: DEFAULT_PREFS.mini.snap,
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
