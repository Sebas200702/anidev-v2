/**
 * Default cast backends, in priority order.
 *
 * @module domains/player/cast/controller/default-backends
 */
import { createAirPlayBackend } from '@player/cast/backends/airplay'
import { createGoogleCastBackend } from '@player/cast/backends/google-cast'
import { createRemotePlaybackBackend } from '@player/cast/backends/remote-playback'
import type { CastBackend } from '@player/cast/types'

/** Creates one instance of every built-in backend. */
export const defaultBackends = (): CastBackend[] => [
  createRemotePlaybackBackend(),
  createAirPlayBackend(),
  createGoogleCastBackend(),
]
