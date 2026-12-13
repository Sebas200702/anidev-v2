/**
 * Constants of the music engine.
 *
 * @module domains/player/engines/audio/constants
 */
import type { EngineCapabilities } from '@player/types'

/** Micro crossfade between the audio and video elements, in milliseconds. */
export const MODE_CROSSFADE_MS = 150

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
