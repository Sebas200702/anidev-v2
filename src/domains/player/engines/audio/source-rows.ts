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
  /** Settles once the rows of the current track answered (or were dropped). */
  whenLoaded(): Promise<void>
  /** Drops the previous track's rows and loads those of `item`. */
  load(item: MusicItem, version: () => number | undefined): void
}

/** Creates the holder; `patch` is where the options are written. */
export const createSourceRows = (
  patch: (change: Partial<MusicSession>) => void
): SourceRows => {
  const state: {
    rows: SourceRow[]
    request?: AbortController
    done: Promise<void>
  } = { rows: [], done: Promise.resolve() }
  return {
    get rows() {
      return state.rows
    },
    whenLoaded: () => state.done,
    load(item, version) {
      state.request?.abort()
      const request = new AbortController()
      state.request = request
      const { signal } = request
      state.rows = []
      state.done = fetchMusicSources(item.payload.musicId, signal).then(
        (loaded) => {
          if (signal.aborted) return
          state.rows = loaded
          applySourceOptions(loaded, version(), patch)
        }
      )
    },
  }
}
