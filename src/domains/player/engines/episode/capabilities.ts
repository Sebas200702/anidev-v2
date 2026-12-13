/**
 * Capabilities the episode engine declares.
 *
 * @module domains/player/engines/episode/capabilities
 */
import type { EngineCapabilities } from '@player/types'

/** Seek, speed, quality, captions, audio tracks and PiP; no crossfade. */
export const CAPABILITIES: EngineCapabilities = {
  seek: true,
  rate: true,
  quality: true,
  captions: true,
  audioTracks: true,
  pip: true,
  cast: false,
  crossfade: false,
  temporal: true,
}
