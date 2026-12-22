/**
 * Public exports for the coordinator service unit.
 *
 * @module domains/player/services/coordinator
 */
export {
  localControls,
  playbackControls,
  setActiveControls,
} from './controls'
export type { PlaybackControls } from './controls'
export {
  fitFadeSeconds,
  getCrossfadeSeconds,
  getNextUid,
  shouldCrossfade,
  shouldPreload,
} from './preload'
export { createCrossfader } from './crossfade'
export type { Crossfader, Incoming } from './crossfade'
export { createCoordinator } from './service'
export type { Coordinator, CoordinatorDeps } from './service'
