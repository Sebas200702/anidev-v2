/**
 * Selectors and hooks over the player state, shared by every surface.
 *
 * @module domains/player/stores/use-player-store/selectors
 */
import { getCurrentUid } from '@player/services/queue'
import type { MediaItem } from '@player/types'
import { usePlayerStore } from './hook'
import type { PlayerState } from './types'

/** Item at the queue cursor, or `undefined` for an empty queue. */
export const selectCurrentItem = (
  state: PlayerState
): MediaItem | undefined => {
  const uid = getCurrentUid(state.queue)
  return uid === undefined ? undefined : state.queue.items[uid]
}

/** Upcoming items in play order (after the cursor). */
export const selectUpcomingUids = (state: PlayerState): string[] =>
  state.queue.playOrder.slice(state.queue.cursor + 1)

/** Subscribes to the current item. */
export const useCurrentItem = () => usePlayerStore(selectCurrentItem)

/** Subscribes to the playback status. */
export const usePlaybackStatus = () =>
  usePlayerStore((state) => state.playback.status)

/** Subscribes to the playback position in seconds (updates a few times/s). */
export const usePlaybackPosition = () =>
  usePlayerStore((state) => state.playback.positionAt.position)

/** Subscribes to the length of the loaded item (0 while unknown). */
export const usePlaybackDuration = () =>
  usePlayerStore(
    (state) =>
      state.playback.durationSeconds ??
      selectCurrentItem(state)?.durationSeconds ??
      0
  )
