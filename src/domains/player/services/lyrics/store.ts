/**
 * Lyric view preferences: language layers and timing offset.
 *
 * @module domains/player/services/lyrics/store
 * @remarks
 * The layers are remembered. The offset and the "fit to this version" choice
 * belong to one song: they are stored per song id and restored by `setSong`.
 */
import { sortLayers } from '@player/utils/lyric-timing'
import type { LyricsSyncMode } from '@player/utils/lyric-timing'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import {
  LYRICS_FIT_KEY_PREFIX,
  LYRICS_OFFSET_KEY_PREFIX,
  LYRICS_PREFS_KEY,
  MAX_OFFSET_MS,
} from './constants'
import { readPrefs, writePrefs } from './prefs-storage'
import type { PrefsStorage, StoredPrefs } from './prefs-storage'
import { DEFAULT_LYRICS_STYLE, normalizeLyricsStyle } from './style'
import type { LyricsStyle } from './style'

/** State and actions of the lyric preferences. */
export interface LyricsPrefs {
  layers: string[]
  /** The lyric view replaces the artwork in audio mode (LETRA ticket). */
  isVisible: boolean
  /** `line` (default): highlight whole lines; `auto`: word sync where reliable. */
  sync: Exclude<LyricsSyncMode, 'word'>
  /** Font, size, weight and colours of the lyrics. */
  style: LyricsStyle
  /** Added to the playback time: positive shows lines earlier. */
  offsetMs: number
  /** Song the offset and fit belong to. */
  songId?: number
  /** Timestamps are scaled to the length of the playing version. */
  isFitted: boolean
  setSong(songId?: number): void
  toggleFit(): void
  toggleLayer(layer: string): void
  toggleVisible(): void
  setSync(sync: LyricsPrefs['sync']): void
  /** Merges a (validated) change into the style. */
  setStyle(change: Partial<LyricsStyle>): void
  resetStyle(): void
  nudgeOffset(deltaMs: number): void
  resetOffset(): void
}

/** Creates a preferences store over `storage`. */
export const createLyricsPrefsStore = (storage?: PrefsStorage) =>
  createStore<LyricsPrefs>()((set, get) => {
    const save = (change: Partial<StoredPrefs>) => {
      set(change)
      const { layers, isVisible, sync, style } = get()
      writePrefs({ layers, isVisible, sync, style }, storage)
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
      setStyle: (change) =>
        save({ style: normalizeLyricsStyle({ ...get().style, ...change }) }),
      resetStyle: () => save({ style: DEFAULT_LYRICS_STYLE }),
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

// Changed in another tab or in the preferences page.
globalThis.addEventListener?.('storage', (event) => {
  if (event.key === LYRICS_PREFS_KEY) {
    lyricsPrefsStore.setState(readPrefs(getBrowserStorage()))
  }
})

/** Subscribes a component to a slice of the lyric preferences. */
export const useLyricsPrefs = <T>(selector: (state: LyricsPrefs) => T): T =>
  useStore(lyricsPrefsStore, selector)
