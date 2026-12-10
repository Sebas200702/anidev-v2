/**
 * Pure helpers shared by the music list row and grid tile.
 *
 * @module domains/search/components/search-song-card/helpers
 */
import { THEME_STORES } from '@anime/components/anime-themes/constants'
import type { QuickSearchStream } from '@shared/components/quick-search/types'
import type { TablerIcon } from '@tabler/icons-react'
import { WAVEFORM_LEVELS } from './constants'

/** One store link a song card renders. */
export interface SongStore {
  icon: TablerIcon
  name: string
  url: string
}

/**
 * The song's stream links that have a store glyph, in the order given.
 */
export const getSongStores = (
  streams: readonly QuickSearchStream[] | undefined
): SongStore[] =>
  (streams ?? []).flatMap(({ provider, url }) => {
    const store = THEME_STORES[provider]
    return store ? [{ icon: store.icon, name: store.name, url }] : []
  })

const hashSeed = (seed: string): number => {
  let hash = 2166136261
  for (const char of seed) {
    hash ^= char.codePointAt(0) ?? 0
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/**
 * Decorative waveform: one height step per bar, stable for a given song so
 * the shape never changes between renders.
 *
 * @remarks Park–Miller steps from an FNV-1a hash of the seed, eased by a
 * slow sine so neighbouring bars look like one sound.
 */
export const getWaveformLevels = (seed: string, count: number): number[] => {
  let state = (hashSeed(seed) % 2147483646) + 1
  return Array.from({ length: count }, (_, index) => {
    state = (state * 16807) % 2147483647
    const noise = state / 2147483647
    const swell = (Math.sin(index / 4 + (state % 7)) + 1) / 2
    const level = Math.floor((noise * 0.55 + swell * 0.45) * WAVEFORM_LEVELS)
    return Math.min(WAVEFORM_LEVELS - 1, level)
  })
}
