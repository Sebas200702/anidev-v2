/**
 * Initial player state, hydrated from storage.
 *
 * @module domains/player/stores/use-player-store/initial
 * @remarks
 * A saved queue is restored **paused** at its saved position: a reload never
 * starts audio or video on its own.
 */
import { readPrefs, readQueueSnapshot } from '@player/services/persistence'
import { createQueueState, getCurrentUid } from '@player/services/queue'
import type { PlaybackState } from '@player/types'
import type { PlayerState } from './types'

/** Playback state for a freshly loaded `uid` (idle when there is none). */
export const createPlayback = (
  uid: string | undefined,
  position: number,
  status: PlaybackState['status'],
  rate = 1
): PlaybackState => ({
  uid: uid ?? null,
  status: uid === undefined ? 'idle' : status,
  positionAt: { position, wallClock: Date.now() },
  rate,
})

/** Builds the state from `localStorage` (defaults when unavailable). */
export const createInitialState = (): PlayerState => {
  const snapshot = readQueueSnapshot()
  const queue = snapshot?.queue ?? createQueueState()
  return {
    queue,
    playback: createPlayback(
      getCurrentUid(queue),
      snapshot?.position ?? 0,
      'paused'
    ),
    ui: { layerMode: 'hidden', isQueueOpen: false },
    prefs: readPrefs(),
  }
}
