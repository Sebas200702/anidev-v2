/**
 * Playback and UI state held next to the queue in the player store.
 *
 * @module domains/player/types/playback
 */

import type { CaptionsState } from './engine'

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
interface PositionAnchor {
  /** Position in seconds (page index for paged media) at `wallClock`. */
  position: number
  /** Epoch milliseconds (`Date.now()`) when `position` was sampled. */
  wallClock: number
}

/** What the active engine reports about the loaded item (all optional). */
export interface PlaybackDetails {
  /** Playback speeds the engine offers. */
  rates?: number[]
  /** Active vertical resolution, informational only. */
  qualityHeight?: number
  captions?: CaptionsState
}

/** State of the item currently loaded in an engine. */
export interface PlaybackState {
  uid: string | null
  status: PlaybackStatus
  positionAt: PositionAnchor
  /** Length of the loaded item once its engine knows it (seconds or pages). */
  durationSeconds?: number
  rate: number
  /** `true` while an engine loads the item, even when the store is paused. */
  isLoading?: boolean
  /** `true` while the engine swaps the playing source (same item). */
  isSwitching?: boolean
  /** Details of the active engine; cleared when the item changes. */
  details?: PlaybackDetails
}

/** Where the media layer is rendered. */
export type LayerMode = 'hidden' | 'docked' | 'mini'

/** Ephemeral UI state (never persisted). */
export interface UiState {
  layerMode: LayerMode
  isQueueOpen: boolean
  /** Closed on this item while it rested; it shows again once it plays. */
  dismissedUid?: string
}
