/**
 * Public exports for the coordinator service unit.
 *
 * @module domains/player/services/coordinator
 */
export {
  playbackControls,
  setActiveControls,
} from './controls'
export type { PlaybackControls } from './controls'
export { getNextUid, shouldPreload } from './preload'
export { createCoordinator } from './service'
export type { Coordinator, CoordinatorDeps } from './service'
