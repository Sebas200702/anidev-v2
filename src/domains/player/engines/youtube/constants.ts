/**
 * Constants for the YouTube trailer engine.
 *
 * @module domains/player/engines/youtube/constants
 */
import type { EngineCapabilities, EngineEvent } from '@player/types'

/** Only origin whose messages the engine accepts. */
export const YOUTUBE_ORIGIN = 'https://www.youtube-nocookie.com'

/** Embed URL prefix; the video id is appended. */
export const YOUTUBE_EMBED_URL = `${YOUTUBE_ORIGIN}/embed`

/** Fixed embed parameters: our UI owns the controls, no related videos. */
export const YOUTUBE_EMBED_PARAMS = {
  enablejsapi: '1',
  controls: '0',
  disablekb: '1',
  rel: '0',
  iv_load_policy: '3',
  fs: '0',
  modestbranding: '1',
  playsinline: '1',
} as const

/** YouTube player states reported by `onStateChange` / `infoDelivery`. */
export const YOUTUBE_STATE = {
  unstarted: -1,
  ended: 0,
  playing: 1,
  paused: 2,
  buffering: 3,
  cued: 5,
} as const

/** Volume fade granularity. */
export const FADE_STEP_MS = 50

/** YouTube volume range is 0-100. */
export const YOUTUBE_MAX_VOLUME = 100

/** Fatal error emitted when the embed reports a playback failure. */
export const TRAILER_ERROR_EVENT = {
  type: 'error',
  message: "This trailer can't be played right now.",
  fatal: true,
} as const satisfies EngineEvent

/** Trailers are seekable and rate-controlled; the iframe hides the rest. */
export const YOUTUBE_CAPABILITIES: EngineCapabilities = {
  seek: true,
  rate: true,
  quality: false,
  captions: true,
  audioTracks: false,
  pip: false,
  cast: false,
  crossfade: true,
  temporal: true,
}

/** Vertical resolution behind each quality name the embed reports. */
export const YOUTUBE_QUALITY_HEIGHTS: Readonly<Record<string, number>> = {
  tiny: 144,
  small: 240,
  medium: 360,
  large: 480,
  hd720: 720,
  hd1080: 1080,
  hd1440: 1440,
  hd2160: 2160,
  highres: 4320,
}

/** Embed module that renders subtitles. */
export const CAPTIONS_MODULE = 'captions'
