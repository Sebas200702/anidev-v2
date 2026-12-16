/**
 * State of the preview slot as a store.
 *
 * @module domains/player/services/preview/store
 */
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import type { PreviewState } from './types'

/** Singleton store of the preview slot. */
export const previewStore = createStore<PreviewState>()(() => ({
  status: 'idle',
  position: 0,
  duration: 0,
}))

/** Subscribes a component to a slice of the preview state. */
export const usePreview = <T>(selector: (state: PreviewState) => T): T =>
  useStore(previewStore, selector)
