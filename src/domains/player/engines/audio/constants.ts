/**
 * Constants of the music engine.
 *
 * @module domains/player/engines/audio/constants
 */
import type { EngineCapabilities } from '@player/types'

/** Micro crossfade between the audio and video elements, in milliseconds. */
export const MODE_CROSSFADE_MS = 150

/** Longest a video may take to become playable before the switch gives up. */
export const VIDEO_LOAD_TIMEOUT_MS = 30_000

/**
 * Waits before each retry of a video that errored while loading: the proxy
 * answers 503/429 when the upstream host throttles, which clears in seconds.
 */
export const VIDEO_LOAD_RETRY_DELAYS_MS = [600, 1800] as const

/** Capabilities of the music engine. */
export const MUSIC_CAPABILITIES: EngineCapabilities = {
  seek: true,
  rate: true,
  quality: false,
  captions: false,
  audioTracks: false,
  pip: false,
  cast: false,
  crossfade: true,
  temporal: true,
}
