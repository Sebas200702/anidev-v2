/**
 * Whether the episode's video is out of the page, in a floating window.
 *
 * @module domains/player/engines/episode/pip/state
 * @remarks
 * Covers the Document and the native Picture-in-Picture; the video events
 * write it. It is not part of the episode session because the window stays
 * open across episodes, and the session resets with each one.
 */
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

/** State of the floating window. */
export interface PipState {
  isOpen: boolean
}

/** Singleton store of the floating window. */
export const pipStore = createStore<PipState>()(() => ({ isOpen: false }))

/** `true` while the video plays in a floating window. */
export const useIsPipOpen = (): boolean =>
  useStore(pipStore, (state) => state.isOpen)
