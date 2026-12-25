/**
 * What applies to a settings group where nothing is stored.
 *
 * @module domains/settings/components/data-panel/defaults
 * @remarks Some readers store every field back, defaults included.
 */
import { readPrefs as readLyrics } from '@player/services/lyrics'
import { sanitizePrefs } from '@player/services/persistence'
import { parseVisual } from '@player/utils/manga-visual'
import { SETTINGS_KEYS } from '@settings/constants'

export const defaultsOf = (key: string): unknown => {
  switch (key) {
    case SETTINGS_KEYS.player:
      return sanitizePrefs({})
    case SETTINGS_KEYS.music:
      return { mode: 'audio' }
    case SETTINGS_KEYS.lyrics:
      return { ...readLyrics(), version: 2 }
    case SETTINGS_KEYS.reader:
      // The reader's barrel drags the router in; a test pins these.
      return { animation: 'slide', fit: 'height', visual: parseVisual(null) }
    default:
      return {}
  }
}
