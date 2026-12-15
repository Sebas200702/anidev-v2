/**
 * Pure selectors over the player state.
 *
 * @module domains/player/stores/use-player-store/selectors
 * @remarks
 * Framework-free: vanilla scripts import this file (not the barrel) so React
 * is never pulled in. The hooks built on top live in `selector-hooks.ts`.
 */
import { getCurrentUid } from '@player/services/queue'
import type { MediaItem } from '@player/types'
import type { PlayerState } from './types'

/** Item at the queue cursor, or `undefined` for an empty queue. */
export const selectCurrentItem = (
  state: PlayerState
): MediaItem | undefined => {
  const uid = getCurrentUid(state.queue)
  return uid === undefined ? undefined : state.queue.items[uid]
}

/** Upcoming uids in play order (after the cursor). */
export const selectUpcomingUids = (state: PlayerState): string[] =>
  state.queue.playOrder.slice(state.queue.cursor + 1)

/**
 * Pressing Next would move on: something follows the current item, or the
 * queue repeats. A lone song (played from its page) has nothing next.
 */
export const selectCanNext = ({ queue }: PlayerState): boolean =>
  queue.cursor + 1 < queue.playOrder.length || queue.repeat === 'all'

/**
 * Status surfaces show: `loading` while an engine loads the item, even when
 * the store itself is paused (a restored or idle item never autoplays), and
 * while the engine swaps the source of the playing item.
 */
export const selectDisplayStatus = (state: PlayerState) => {
  const { status, isLoading, isSwitching } = state.playback
  if (isSwitching && status !== 'error') return 'loading'
  return isLoading && (status === 'paused' || status === 'idle')
    ? 'loading'
    : status
}

/** Length of the loaded item in seconds (0 while unknown). */
export const selectDuration = (state: PlayerState): number =>
  state.playback.durationSeconds ??
  selectCurrentItem(state)?.durationSeconds ??
  0

/** What the current item says about one music track. */
export type TrackStatus = 'idle' | 'playing' | 'paused' | 'error'

/**
 * Status of track `musicId` for launcher buttons: `idle` unless it is the
 * current item, otherwise how it is playing.
 */
export const selectTrackStatus = (
  state: PlayerState,
  musicId: number | undefined
): TrackStatus => {
  const current = selectCurrentItem(state)
  if (current?.kind !== 'music' || current.payload.musicId !== musicId)
    return 'idle'
  const { status } = state.playback
  if (status === 'playing' || status === 'error') return status
  return status === 'paused' ? 'paused' : 'idle'
}
