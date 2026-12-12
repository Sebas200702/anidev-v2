/**
 * Public exports for the player store unit.
 *
 * @module domains/player/stores/use-player-store
 */
export { usePlayerStore } from './hook'
export { createInitialState } from './initial'
export { startPlayerPersistence } from './persist'
export { createPlayerStore, playerStore } from './store'
export type { PlayerState } from './types'
export {
  selectCurrentItem,
  selectUpcomingUids,
  useCurrentItem,
  usePlaybackDuration,
  usePlaybackPosition,
  usePlaybackStatus,
} from './selectors'
