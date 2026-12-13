/**
 * React hooks over the player state, shared by every surface.
 *
 * @module domains/player/stores/use-player-store/selector-hooks
 */
import { usePlayerStore } from './hook'
import {
  selectCurrentItem,
  selectDisplayStatus,
  selectDuration,
} from './selectors'

/** Subscribes to the current item. */
export const useCurrentItem = () => usePlayerStore(selectCurrentItem)

/** Subscribes to the playback status. */
export const usePlaybackStatus = () => usePlayerStore(selectDisplayStatus)

/** Subscribes to the length the engine reported (0 until its metadata loads). */
export const useLoadedDuration = () =>
  usePlayerStore((state) => state.playback.durationSeconds ?? 0)

/** Subscribes to the playback position in seconds (a few updates a second). */
export const usePlaybackPosition = () =>
  usePlayerStore((state) => state.playback.positionAt.position)

/** Subscribes to the length of the loaded item (0 while unknown). */
export const usePlaybackDuration = () => usePlayerStore(selectDuration)
