/**
 * Music preferences kept in `localStorage`.
 *
 * @module domains/player/engines/audio/session/prefs
 */

const KEY = 'anidev:player:music-prefs'

/** Persisted music preferences. */
export interface MusicPrefs {
  normalize: boolean
  /** Last mode the viewer chose; the next tracks start in it. */
  mode: 'audio' | 'video'
}

/** Reads the preferences; defaults when missing or unreadable. */
export const readMusicPrefs = (): MusicPrefs => {
  try {
    const parsed: unknown = JSON.parse(
      globalThis.localStorage?.getItem(KEY) ?? ''
    )
    const saved =
      typeof parsed === 'object' && parsed !== null
        ? (parsed as Partial<MusicPrefs>)
        : {}
    return {
      normalize: saved.normalize === true,
      mode: saved.mode === 'video' ? 'video' : 'audio',
    }
  } catch {
    return { normalize: false, mode: 'audio' }
  }
}

/** Saves the given preferences over the stored ones; failures are ignored. */
export const writeMusicPrefs = (change: Partial<MusicPrefs>): void => {
  try {
    globalThis.localStorage?.setItem(
      KEY,
      JSON.stringify({ ...readMusicPrefs(), ...change })
    )
  } catch {
    // The choice then only lasts until the page closes.
  }
}
