/**
 * Music preferences kept in `localStorage`.
 *
 * @module domains/player/engines/audio/session/prefs
 */

const KEY = 'anidev:player:music-prefs'

/** Persisted music preferences. */
export interface MusicPrefs {
  /** Last mode the viewer chose; the next tracks start in it. */
  mode: 'audio' | 'video'
}

const listeners = new Set<(prefs: MusicPrefs) => void>()

/** Calls `listener` whenever a write changes the stored mode. */
export const onMusicPrefsChange = (
  listener: (prefs: MusicPrefs) => void
): (() => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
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
      mode: saved.mode === 'video' ? 'video' : 'audio',
    }
  } catch {
    return { mode: 'audio' }
  }
}

/** Saves the given preferences over the stored ones; failures are ignored. */
export const writeMusicPrefs = (change: Partial<MusicPrefs>): void => {
  const before = readMusicPrefs()
  const after = { ...before, ...change }
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(after))
  } catch {
    // The choice then only lasts until the page closes.
  }
  if (after.mode === before.mode) return
  for (const listener of listeners) listener(after)
}
