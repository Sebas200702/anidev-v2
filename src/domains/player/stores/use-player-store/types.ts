/**
 * Shape of the global player state.
 *
 * @module domains/player/stores/use-player-store/types
 */
import type {
  PlaybackState,
  PlayerPrefs,
  QueueState,
  UiState,
} from '@player/types'

/** Everything the player keeps in one vanilla store. */
export interface PlayerState {
  queue: QueueState
  playback: PlaybackState
  ui: UiState
  prefs: PlayerPrefs
}
