/**
 * Playback and UI state held next to the queue in the player store.
 *
 * @module domains/player/types/playback
 */

/** Playback status of the current item. */
export type PlaybackStatus =
  | 'idle'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'ended'
  | 'error'

/**
 * Position anchored to a wall-clock instant, so any client can derive the
 * current position without streaming `timeupdate` events.
 */
export interface PositionAnchor {
  /** Position in seconds (page index for paged media) at `wallClock`. */
  position: number
  /** Epoch milliseconds (`Date.now()`) when `position` was sampled. */
  wallClock: number
}

/** State of the item currently loaded in an engine. */
export interface PlaybackState {
  uid: string | null
  status: PlaybackStatus
  positionAt: PositionAnchor
  /** Length of the loaded item once its engine knows it (seconds or pages). */
  durationSeconds?: number
  rate: number
}

/** Where the media layer is rendered. */
export type LayerMode = 'hidden' | 'docked' | 'mini'

/** Ephemeral UI state (never persisted). */
export interface UiState {
  layerMode: LayerMode
  isQueueOpen: boolean
}
