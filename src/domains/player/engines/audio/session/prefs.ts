/**
 * Music preferences kept in `localStorage`.
 *
 * @module domains/player/engines/audio/session/prefs
 */

const KEY = 'anidev:player:music-prefs'

/** Persisted music preferences. */
export interface MusicPrefs {
  normalize: boolean
}

/** Reads the preferences; defaults when missing or unreadable. */
export const readMusicPrefs = (): MusicPrefs => {
  try {
    const parsed: unknown = JSON.parse(
      globalThis.localStorage?.getItem(KEY) ?? ''
    )
    const normalize =
      typeof parsed === 'object' && parsed !== null
        ? (parsed as Partial<MusicPrefs>).normalize
        : undefined
    return { normalize: normalize === true }
  } catch {
    return { normalize: false }
  }
}

/** Saves the preferences; storage failures are ignored. */
export const writeMusicPrefs = (prefs: MusicPrefs): void => {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(prefs))
  } catch {
    // The choice then only lasts until the page closes.
  }
}
