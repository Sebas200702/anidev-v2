/**
 * Lyric view preferences: language layers and timing offset.
 *
 * @module domains/player/services/lyrics/store
 * @remarks
 * The layers are remembered; the offset belongs to the track being played
 * and starts again at zero with every track.
 */
import { LYRIC_LAYERS } from '@player/utils/lyric-timing'
import type { LyricLayer } from '@player/utils/lyric-timing'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { DEFAULT_LAYERS, LYRICS_PREFS_KEY, MAX_OFFSET_MS } from './constants'

/** State and actions of the lyric preferences. */
export interface LyricsPrefs {
  layers: LyricLayer[]
  /** The lyric view replaces the artwork in audio mode (LETRA ticket). */
  isVisible: boolean
  /** Added to the playback time: positive shows lines earlier. */
  offsetMs: number
  toggleLayer(layer: LyricLayer): void
  toggleVisible(): void
  nudgeOffset(deltaMs: number): void
  resetOffset(): void
}

type PrefsStorage = Pick<Storage, 'getItem' | 'setItem'>

interface StoredPrefs {
  layers: LyricLayer[]
  isVisible: boolean
}

const readPrefs = (storage?: PrefsStorage): StoredPrefs => {
  try {
    const parsed = JSON.parse(storage?.getItem(LYRICS_PREFS_KEY) ?? '')
    const layers = Array.isArray(parsed?.layers)
      ? LYRIC_LAYERS.filter((layer) => parsed.layers.includes(layer))
      : []
    return {
      layers: layers.length > 0 ? layers : [...DEFAULT_LAYERS],
      isVisible: parsed?.isVisible !== false,
    }
  } catch {
    return { layers: [...DEFAULT_LAYERS], isVisible: true }
  }
}

/** Creates a preferences store over `storage`. */
export const createLyricsPrefsStore = (storage?: PrefsStorage) =>
  createStore<LyricsPrefs>()((set, get) => {
    const save = (change: Partial<StoredPrefs>) => {
      set(change)
      const { layers, isVisible } = get()
      try {
        storage?.setItem(
          LYRICS_PREFS_KEY,
          JSON.stringify({ layers, isVisible })
        )
      } catch {
        // The choice then only lasts until the page closes.
      }
    }
    return {
      ...readPrefs(storage),
      offsetMs: 0,
      toggleLayer: (layer) =>
        save({
          layers: LYRIC_LAYERS.filter((entry) =>
            entry === layer
              ? !get().layers.includes(entry)
              : get().layers.includes(entry)
          ),
        }),
      toggleVisible: () => save({ isVisible: !get().isVisible }),
      nudgeOffset: (deltaMs) =>
        set(({ offsetMs }) => ({
          offsetMs: Math.max(
            -MAX_OFFSET_MS,
            Math.min(MAX_OFFSET_MS, offsetMs + deltaMs)
          ),
        })),
      resetOffset: () => set({ offsetMs: 0 }),
    }
  })

const getBrowserStorage = (): PrefsStorage | undefined => {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

/** Singleton store of the shell. */
export const lyricsPrefsStore = createLyricsPrefsStore(getBrowserStorage())

/** Subscribes a component to a slice of the lyric preferences. */
export const useLyricsPrefs = <T>(selector: (state: LyricsPrefs) => T): T =>
  useStore(lyricsPrefsStore, selector)
