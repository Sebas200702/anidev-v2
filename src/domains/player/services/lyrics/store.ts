/**
 * Lyric view preferences: language layers and timing offset.
 *
 * @module domains/player/services/lyrics/store
 * @remarks
 * The layers are remembered. The offset and the "fit to this version" choice
 * belong to one song: they are stored per song id and restored by `setSong`.
 */
import { isLayerId, sortLayers } from '@player/utils/lyric-timing'
import type { LyricLayer, LyricsSyncMode } from '@player/utils/lyric-timing'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import {
  DEFAULT_LAYERS,
  LYRICS_FIT_KEY_PREFIX,
  LYRICS_OFFSET_KEY_PREFIX,
  LYRICS_PREFS_KEY,
  MAX_OFFSET_MS,
} from './constants'

/** State and actions of the lyric preferences. */
export interface LyricsPrefs {
  layers: LyricLayer[]
  /** The lyric view replaces the artwork in audio mode (LETRA ticket). */
  isVisible: boolean
  /** `line`: highlight whole lines only; `auto`: word sync where reliable. */
  sync: Exclude<LyricsSyncMode, 'word'>
  /** Added to the playback time: positive shows lines earlier. */
  offsetMs: number
  /** Song the offset and fit belong to. */
  songId?: number
  /** Timestamps are scaled to the length of the playing version. */
  isFitted: boolean
  setSong(songId?: number): void
  toggleFit(): void
  toggleLayer(layer: LyricLayer): void
  toggleVisible(): void
  setSync(sync: LyricsPrefs['sync']): void
  nudgeOffset(deltaMs: number): void
  resetOffset(): void
}

type PrefsStorage = Pick<Storage, 'getItem' | 'setItem'> &
  Partial<Pick<Storage, 'removeItem'>>

interface StoredPrefs {
  layers: LyricLayer[]
  isVisible: boolean
  sync: LyricsPrefs['sync']
}

const readPrefs = (storage?: PrefsStorage): StoredPrefs => {
  try {
    const parsed = JSON.parse(storage?.getItem(LYRICS_PREFS_KEY) ?? '')
    const layers = Array.isArray(parsed?.layers)
      ? sortLayers(parsed.layers.filter(isLayerId))
      : []
    return {
      layers: layers.length > 0 ? layers : [...DEFAULT_LAYERS],
      isVisible: parsed?.isVisible !== false,
      sync: parsed?.sync === 'line' ? 'line' : 'auto',
    }
  } catch {
    return { layers: [...DEFAULT_LAYERS], isVisible: true, sync: 'auto' }
  }
}

/** Creates a preferences store over `storage`. */
export const createLyricsPrefsStore = (storage?: PrefsStorage) =>
  createStore<LyricsPrefs>()((set, get) => {
    const save = (change: Partial<StoredPrefs>) => {
      set(change)
      const { layers, isVisible, sync } = get()
      try {
        storage?.setItem(
          LYRICS_PREFS_KEY,
          JSON.stringify({ layers, isVisible, sync })
        )
      } catch {
        // The choice then only lasts until the page closes.
      }
    }
    const persist = (prefix: string, value?: string) => {
      const { songId } = get()
      if (songId === undefined) return
      try {
        if (value === undefined) storage?.removeItem?.(`${prefix}:${songId}`)
        else storage?.setItem(`${prefix}:${songId}`, value)
      } catch {
        // The choice then only lasts until the page closes.
      }
    }
    const readSong = (prefix: string, songId?: number) =>
      songId === undefined ? null : storage?.getItem(`${prefix}:${songId}`)
    return {
      ...readPrefs(storage),
      offsetMs: 0,
      isFitted: false,
      setSong: (songId) => {
        const stored = Number(readSong(LYRICS_OFFSET_KEY_PREFIX, songId))
        set({
          songId,
          offsetMs: Number.isFinite(stored) ? stored : 0,
          isFitted: readSong(LYRICS_FIT_KEY_PREFIX, songId) === '1',
        })
      },
      toggleFit: () => {
        set({ isFitted: !get().isFitted })
        persist(LYRICS_FIT_KEY_PREFIX, get().isFitted ? '1' : undefined)
      },
      toggleLayer: (layer) =>
        save({
          layers: sortLayers(
            get().layers.includes(layer)
              ? get().layers.filter((entry) => entry !== layer)
              : [...get().layers, layer]
          ),
        }),
      toggleVisible: () => save({ isVisible: !get().isVisible }),
      setSync: (sync) => save({ sync }),
      nudgeOffset: (deltaMs) => {
        set(({ offsetMs }) => ({
          offsetMs: Math.max(
            -MAX_OFFSET_MS,
            Math.min(MAX_OFFSET_MS, offsetMs + deltaMs)
          ),
        }))
        persist(LYRICS_OFFSET_KEY_PREFIX, String(get().offsetMs))
      },
      resetOffset: () => {
        set({ offsetMs: 0 })
        persist(LYRICS_OFFSET_KEY_PREFIX)
      },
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
