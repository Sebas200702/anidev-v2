/**
 * React hooks over the player state, shared by every surface.
 *
 * @module domains/player/stores/use-player-store/selector-hooks
 */
import { usePlayerStore } from './hook'
import { selectCurrentItem, selectDuration } from './selectors'

/** Subscribes to the current item. */
export const useCurrentItem = () => usePlayerStore(selectCurrentItem)

/** Subscribes to the playback status. */
export const usePlaybackStatus = () =>
  usePlayerStore((state) => state.playback.status)

/** Subscribes to the playback position in seconds (a few updates a second). */
export const usePlaybackPosition = () =>
  usePlayerStore((state) => state.playback.positionAt.position)

/** Subscribes to the length of the loaded item (0 while unknown). */
export const usePlaybackDuration = () => usePlayerStore(selectDuration)
