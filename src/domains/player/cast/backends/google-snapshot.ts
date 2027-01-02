/**
 * Snapshot of the Cast remote player.
 *
 * @module domains/player/cast/backends/google-snapshot
 */
import type { RemoteSnapshot } from '@player/cast/types'
import type { RemotePlayerLike } from './sdk-types'

export const isPlayingNow = (player: RemotePlayerLike) =>
  player.playerState === 'PLAYING' || player.playerState === 'BUFFERING'

export const snapshotOf = (
  player: RemotePlayerLike,
  hasFailed = false
): RemoteSnapshot => ({
  position: player.currentTime,
  duration: player.duration,
  isPlaying: isPlayingNow(player),
  isPaused: player.playerState === 'PAUSED',
  hasEnded: false,
  hasFailed,
})
