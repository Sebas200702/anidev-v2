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
  /** Added to the playback time: positive shows lines earlier. */
  offsetMs: number
  toggleLayer(layer: LyricLayer): void
  nudgeOffset(deltaMs: number): void
  resetOffset(): void
}

type PrefsStorage = Pick<Storage, 'getItem' | 'setItem'>

const readLayers = (storage?: PrefsStorage): LyricLayer[] => {
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(LYRICS_PREFS_KEY) ?? '')
    if (Array.isArray(parsed)) {
      const layers = LYRIC_LAYERS.filter((layer) => parsed.includes(layer))
      if (layers.length > 0) return layers
    }
  } catch {
    // Missing or unreadable: use the defaults.
  }
  return [...DEFAULT_LAYERS]
}

/** Creates a preferences store over `storage`. */
export const createLyricsPrefsStore = (storage?: PrefsStorage) =>
  createStore<LyricsPrefs>()((set, get) => ({
    layers: readLayers(storage),
    offsetMs: 0,
    toggleLayer(layer) {
      const { layers } = get()
      const next = LYRIC_LAYERS.filter((entry) =>
        entry === layer ? !layers.includes(entry) : layers.includes(entry)
      )
      set({ layers: next })
      try {
        storage?.setItem(LYRICS_PREFS_KEY, JSON.stringify(next))
      } catch {
        // The choice then only lasts until the page closes.
      }
    },
    nudgeOffset: (deltaMs) =>
      set(({ offsetMs }) => ({
        offsetMs: Math.max(
          -MAX_OFFSET_MS,
          Math.min(MAX_OFFSET_MS, offsetMs + deltaMs)
        ),
      })),
    resetOffset: () => set({ offsetMs: 0 }),
  }))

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
