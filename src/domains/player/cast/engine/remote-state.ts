/**
 * Pure mapping of receiver state onto the engine contract.
 *
 * @module domains/player/cast/engine/remote-state
 */
import type { EngineEvent, EngineSnapshot } from '@player/types'
import type { CastChange, RemoteSnapshot } from '@player/cast/types'

/** Engine event a receiver change is reported as. */
export const CHANGE_EVENTS: Record<CastChange, EngineEvent> = {
  time: { type: 'timeupdate' },
  status: { type: 'statuschange' },
  ended: { type: 'ended' },
  // A receiver error is never the end of the episode: the UI shows it.
  error: { type: 'statuschange' },
}

/** The local snapshot with position, duration and status from the receiver. */
export const mergeRemoteSnapshot = (
  base: EngineSnapshot,
  remote: RemoteSnapshot | undefined
): EngineSnapshot =>
  remote
    ? {
        ...base,
        position: remote.position,
        duration: remote.duration || base.duration,
        status: remote.isPlaying ? 'playing' : 'paused',
      }
    : base
