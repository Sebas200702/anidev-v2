/**
 * Session store of looked-up trailer titles.
 *
 * @module domains/player/services/trailer-meta/store
 * @remarks
 * Each video is asked once per session (also when the answer failed), and
 * concurrent requests share the same call.
 */
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { fetchTrailerMeta, type MetaFetcher } from './service'
import type { TrailerMeta } from './types'

/** State and action of the store. */
export interface TrailerMetaState {
  byId: Record<string, TrailerMeta | undefined>
  /** Looks `youtubeId` up unless it was already asked. */
  load(youtubeId: string): Promise<void>
}

/** Creates a store over `fetcher`. */
export const createTrailerMetaStore = (fetcher?: MetaFetcher) => {
  const asked = new Map<string, Promise<void>>()
  return createStore<TrailerMetaState>()((set) => ({
    byId: {},
    load: (youtubeId) => {
      const pending = asked.get(youtubeId)
      if (pending) return pending
      const request = fetchTrailerMeta(youtubeId, fetcher).then((meta) => {
        if (meta)
          set((state) => ({ byId: { ...state.byId, [youtubeId]: meta } }))
      })
      asked.set(youtubeId, request)
      return request
    },
  }))
}

/** Singleton store of the shell. */
export const trailerMetaStore = createTrailerMetaStore()

/** Subscribes a component to a slice of the looked-up titles. */
export const useTrailerMeta = <T>(
  selector: (state: TrailerMetaState) => T
): T => useStore(trailerMetaStore, selector)
