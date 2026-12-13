/**
 * React binding for the player store.
 *
 * @module domains/player/stores/use-player-store/hook
 */
import { useStore } from 'zustand'
import { playerStore } from './store'
import type { PlayerState } from './types'

/**
 * Subscribes a component to a slice of the player state.
 *
 * @example
 * const current = usePlayerStore((state) => state.playback.uid)
 */
export const usePlayerStore = <T>(selector: (state: PlayerState) => T): T =>
  useStore(playerStore, selector)
