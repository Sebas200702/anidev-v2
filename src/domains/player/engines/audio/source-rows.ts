/**
 * The `/sources` rows of the track an engine is playing.
 *
 * @module domains/player/engines/audio/source-rows
 */
import type { MusicItem } from '@player/types'
import type { MusicSession } from './session'
import {
  applySourceOptions,
  fetchMusicSources,
  type SourceRow,
} from './sources'

/** Rows of the current track, reloaded on every new one. */
export interface SourceRows {
  readonly rows: SourceRow[]
  /** Drops the previous track's rows and loads those of `item`. */
  load(item: MusicItem, version: () => number | undefined): void
}

/** Creates the holder; `patch` is where the options are written. */
export const createSourceRows = (
  patch: (change: Partial<MusicSession>) => void
): SourceRows => {
  const state: { rows: SourceRow[]; request?: AbortController } = { rows: [] }
  return {
    get rows() {
      return state.rows
    },
    load(item, version) {
      state.request?.abort()
      const request = new AbortController()
      state.request = request
      const { signal } = request
      state.rows = []
      void fetchMusicSources(item.payload.musicId, signal).then((loaded) => {
        if (signal.aborted) return
        state.rows = loaded
        applySourceOptions(loaded, version(), patch)
      })
    },
  }
}
