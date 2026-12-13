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
  useCurrentItem,
  useLoadedDuration,
  usePlaybackDuration,
  usePlaybackPosition,
  usePlaybackStatus,
} from './selector-hooks'
export {
  selectCurrentItem,
  selectDuration,
  selectTrackStatus,
  selectUpcomingUids,
} from './selectors'
export type { TrackStatus } from './selectors'
