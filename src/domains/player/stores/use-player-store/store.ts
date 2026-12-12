/**
 * Framework-free player store (`zustand/vanilla`).
 *
 * @module domains/player/stores/use-player-store/store
 * @remarks
 * Import this file (not the barrel) from vanilla scripts: the barrel also
 * exports the React hook, which pulls React in.
 */
import { createStore } from 'zustand/vanilla'
import { createInitialState } from './initial'
import type { PlayerState } from './types'

/** Creates an independent store, hydrated from `localStorage` by default. */
export const createPlayerStore = (
  initial: PlayerState = createInitialState()
) => createStore<PlayerState>()(() => initial)

/** Application-wide singleton. */
export const playerStore = createPlayerStore()
