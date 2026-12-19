/**
 * Per-anime language preference, kept in `localStorage` (E4).
 *
 * @module domains/player/engines/episode/language-pref/util
 * @remarks
 * Every access is wrapped in try/catch: storage can be blocked or corrupt and
 * playback must never notice.
 */
import { LANGUAGE_PREF_KEY_PREFIX } from '@player/constants'
import { isRememberingTitles } from '@player/services/persistence'
import { languageKey } from '@player/engines/episode/languages'
import type { PlaybackLanguageOption } from '@player/engines/episode/languages'

/** What the viewer last chose for one anime. */
export interface LanguagePref {
  /** Option key such as `sub:es` or `dub:en`. */
  key: string
  /** The soft subtitle track was turned off. */
  isSubtitleOff: boolean
}

const storageKey = (malId: number) => `${LANGUAGE_PREF_KEY_PREFIX}${malId}`

/**
 * Stored preference of an anime, `undefined` when none, unreadable or when
 * the viewer does not want choices kept for each title.
 */
export const readLanguagePref = (malId: number): LanguagePref | undefined => {
  if (!isRememberingTitles()) return undefined
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(storageKey(malId)) ?? 'null'
    )
    if (typeof parsed !== 'object' || parsed === null) return undefined
    const { key, isSubtitleOff } = parsed as Partial<LanguagePref>
    return typeof key === 'string'
      ? { key, isSubtitleOff: isSubtitleOff === true }
      : undefined
  } catch {
    return undefined
  }
}

/** Stores the preference of an anime; failures are ignored. */
export const writeLanguagePref = (malId: number, pref: LanguagePref): void => {
  if (!isRememberingTitles()) return
  try {
    localStorage.setItem(storageKey(malId), JSON.stringify(pref))
  } catch {
    // Storage blocked or full: the choice just does not persist.
  }
}

/** The stored option, only when this episode still offers it. */
export const resolvePreferredOption = (
  languages: readonly PlaybackLanguageOption[],
  pref: LanguagePref | undefined
): PlaybackLanguageOption | undefined =>
  pref
    ? languages.find((option) => languageKey(option) === pref.key)
    : undefined
