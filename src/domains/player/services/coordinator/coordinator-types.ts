/**
 * Public shape of a running coordinator.
 *
 * @module domains/player/services/coordinator/coordinator-types
 */
import type { ExtrasControls } from '@player/services/music-extras'
import type { PlaybackControls } from './controls'

/** Running coordinator. */
export interface Coordinator {
  controls: PlaybackControls
  /** Sleep timer commands. */
  extras: ExtrasControls
  /** Begins reacting to the store; returns the stop function. */
  start(): () => void
}
