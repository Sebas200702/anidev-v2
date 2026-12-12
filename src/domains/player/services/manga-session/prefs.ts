/**
 * Persistence of the reader's own preferences.
 *
 * @module domains/player/services/manga-session/prefs
 * @remarks
 * Separate from `PlayerPrefs` (shared by every engine). Storage may be
 * blocked, so failures only lose the preference.
 */
import { PAGE_ANIMATIONS } from '@player/utils/manga-animation'
import type { PageAnimation } from '@player/utils/manga-animation'
import { parseVisual } from '@player/utils/manga-visual'
import type { MangaReaderPrefs } from './types'

/** `localStorage` key of the reader preferences. */
export const MANGA_PREFS_KEY = 'anidev:manga:reader-prefs'

const FITS = ['width', 'height', 'original'] as const

/** Reads the stored preferences, with defaults for anything missing. */
export const loadPrefs = (storage?: Storage): MangaReaderPrefs => {
  let raw: Record<string, unknown> = {}
  try {
    const parsed: unknown = JSON.parse(
      storage?.getItem(MANGA_PREFS_KEY) ?? '{}'
    )
    if (typeof parsed === 'object' && parsed !== null) {
      raw = parsed as Record<string, unknown>
    }
  } catch {
    raw = {}
  }
  const animation = PAGE_ANIMATIONS.includes(raw.animation as PageAnimation)
    ? (raw.animation as PageAnimation)
    : 'slide'
  const fit = FITS.find((value) => value === raw.fit) ?? 'height'
  return { animation, fit, visual: parseVisual(JSON.stringify(raw.visual)) }
}

/** Stores the preferences; failures are ignored. */
export const savePrefs = (prefs: MangaReaderPrefs, storage?: Storage): void => {
  try {
    storage?.setItem(MANGA_PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // Blocked or full storage only loses the preference.
  }
}
