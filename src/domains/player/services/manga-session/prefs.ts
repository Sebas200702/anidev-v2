/**
 * Persistence of the reader's own preferences.
 *
 * @module domains/player/services/manga-session/prefs
 * @remarks
 * Separate from `PlayerPrefs` (shared by every engine). Storage may be
 * blocked, so failures only lose the preference.
 */
import { isRememberingTitles } from '@player/services/persistence'
import { PAGE_ANIMATIONS } from '@player/utils/manga-animation'
import type { PageAnimation } from '@player/utils/manga-animation'
import { parseVisual } from '@player/utils/manga-visual'
import type { ReadingState } from '@player/engines/manga'
import type { MangaReaderPrefs } from './types'

/** `localStorage` key of the reader preferences. */
export const MANGA_PREFS_KEY = 'anidev:manga:reader-prefs'

const FITS = ['width', 'height', 'original'] as const

const MODES = ['single', 'double', 'vertical', 'horizontal'] as const
const DIRECTIONS = ['rtl', 'ltr', 'vertical'] as const

/** The stored layout, or nothing when it is missing or invalid. */
const parseReading = (value: unknown): { reading?: ReadingState } => {
  const { mode, direction } = (value ?? {}) as Record<string, unknown>
  const validMode = MODES.find((item) => item === mode)
  const validDirection = DIRECTIONS.find((item) => item === direction)
  return validMode && validDirection
    ? { reading: { mode: validMode, direction: validDirection } }
    : {}
}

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
  return {
    animation,
    fit,
    visual: parseVisual(JSON.stringify(raw.visual)),
    ...parseReading(raw.reading),
  }
}

/** Stores the preferences; failures are ignored. */
export const savePrefs = (prefs: MangaReaderPrefs, storage?: Storage): void => {
  try {
    storage?.setItem(MANGA_PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // Blocked or full storage only loses the preference.
  }
}

/** `localStorage` key of the language chosen for one manga. */
const mangaLanguageKey = (mangaId: string): string =>
  `anidev:manga:language:${mangaId}`

/** The language the reader chose for `mangaId`, if any. */
export const loadLanguage = (
  mangaId: string,
  storage?: Storage
): string | undefined => {
  if (!isRememberingTitles()) return undefined
  try {
    return storage?.getItem(mangaLanguageKey(mangaId)) || undefined
  } catch {
    return undefined
  }
}

/** Remembers the language chosen for `mangaId`; failures are ignored. */
export const saveLanguage = (
  mangaId: string,
  language: string,
  storage?: Storage
): void => {
  if (!isRememberingTitles()) return
  try {
    storage?.setItem(mangaLanguageKey(mangaId), language)
  } catch {
    // Blocked or full storage only loses the preference.
  }
}

const readingKey = (mangaId: string): string =>
  `anidev:manga:reading:${mangaId}`

/** The layout chosen for `mangaId`, if any (and if titles are remembered). */
export const loadReading = (
  mangaId: string,
  storage?: Storage
): ReadingState | undefined => {
  if (!isRememberingTitles()) return undefined
  try {
    return parseReading(
      JSON.parse(storage?.getItem(readingKey(mangaId)) ?? 'null')
    ).reading
  } catch {
    return undefined
  }
}

/** Remembers the layout chosen for `mangaId`; failures are ignored. */
export const saveReading = (
  mangaId: string,
  reading: ReadingState,
  storage?: Storage
): void => {
  if (!isRememberingTitles()) return
  try {
    storage?.setItem(readingKey(mangaId), JSON.stringify(reading))
  } catch {
    // Blocked or full storage only loses the preference.
  }
}

/** Runs when another tab or the preferences page changes them. */
export const onPrefsChange = (
  storage: Storage | undefined,
  run: (prefs: MangaReaderPrefs) => void
): void => {
  globalThis.addEventListener?.('storage', (event) => {
    if (event.key === MANGA_PREFS_KEY) run(loadPrefs(storage))
  })
}
