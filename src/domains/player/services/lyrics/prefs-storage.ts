/**
 * Persistence of the remembered lyric preferences.
 *
 * @module domains/player/services/lyrics/prefs-storage
 * @remarks
 * One JSON object under {@link LYRICS_PREFS_KEY}. `version` marks the shape:
 * values saved before it existed held `auto` as an unchosen default, so they
 * start on `line` again.
 */
import { isLayerId, sortLayers } from '@player/utils/lyric-timing'
import type { LyricLayer } from '@player/utils/lyric-timing'
import { DEFAULT_LAYERS, LYRICS_PREFS_KEY } from './constants'
import { DEFAULT_LYRICS_STYLE, normalizeLyricsStyle } from './style'
import type { LyricsStyle } from './style'

/** Storage the preferences are kept in. */
export type PrefsStorage = Pick<Storage, 'getItem' | 'setItem'> &
  Partial<Pick<Storage, 'removeItem'>>

/** The preferences that are remembered across visits. */
export interface StoredPrefs {
  layers: LyricLayer[]
  isVisible: boolean
  /** `line` (default) or `auto` (word sync where reliable). */
  sync: 'auto' | 'line'
  style: LyricsStyle
}

const PREFS_VERSION = 2

/** Reads the remembered preferences; never throws. */
export const readPrefs = (storage?: PrefsStorage): StoredPrefs => {
  try {
    const parsed = JSON.parse(storage?.getItem(LYRICS_PREFS_KEY) ?? '')
    const layers = Array.isArray(parsed?.layers)
      ? sortLayers(parsed.layers.filter(isLayerId))
      : []
    return {
      layers: layers.length > 0 ? layers : [...DEFAULT_LAYERS],
      isVisible: parsed?.isVisible !== false,
      sync:
        parsed?.version === PREFS_VERSION && parsed?.sync === 'auto'
          ? 'auto'
          : 'line',
      style: normalizeLyricsStyle(parsed?.style),
    }
  } catch {
    return {
      layers: [...DEFAULT_LAYERS],
      isVisible: true,
      sync: 'line',
      style: DEFAULT_LYRICS_STYLE,
    }
  }
}

/** Saves the preferences; a full or blocked storage is ignored. */
export const writePrefs = (prefs: StoredPrefs, storage?: PrefsStorage) => {
  try {
    storage?.setItem(
      LYRICS_PREFS_KEY,
      JSON.stringify({ ...prefs, version: PREFS_VERSION })
    )
  } catch {
    // The choice then only lasts until the page closes.
  }
}
