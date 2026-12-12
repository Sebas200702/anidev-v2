/**
 * Queue state shape owned by the pure queue reducer.
 *
 * @module domains/player/types/queue
 */
import type { MediaItem } from './media-item'

/** Repeat behaviour of the queue. */
export type RepeatMode = 'off' | 'all' | 'one'

/** Shuffle flag plus the seed that makes the permutation reproducible. */
export interface ShuffleState {
  enabled: boolean
  seed: number
}

/**
 * Full queue state.
 *
 * @remarks
 * `items` holds every known item (queued and in history) so "previous" can
 * bring back an item the user already removed from the queue.
 */
export interface QueueState {
  items: Record<string, MediaItem>
  /** User order (uids). */
  order: string[]
  /** Equals `order`, or a seeded permutation of it while shuffled. */
  playOrder: string[]
  shuffle: ShuffleState
  repeat: RepeatMode
  /** Index in `playOrder`; `-1` when the queue is empty. */
  cursor: number
  /** Played uids, oldest first, capped at `HISTORY_CAP`. */
  history: string[]
  /** Incremented once per applied command (party sync). */
  revision: number
  /** Incremented when the current item must restart from zero. */
  restartNonce: number
}
