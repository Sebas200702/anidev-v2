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
  cast: true,
  crossfade: true,
  temporal: true,
}

/** Cast format by audio file extension; `webm` keeps the audio-only type. */
export const AUDIO_CAST_FORMATS: Readonly<Record<string, string>> = {
  ogg: 'ogg',
  oga: 'ogg',
  opus: 'opus',
  mp3: 'mp3',
  m4a: 'm4a',
  aac: 'aac',
  flac: 'flac',
  webm: 'audio-webm',
}

/** Cast format of an audio track whose URL has no known extension. */
export const DEFAULT_AUDIO_CAST_FORMAT = 'ogg'

/** Cast format by video file extension. */
export const VIDEO_CAST_FORMATS: Readonly<Record<string, string>> = {
  mp4: 'mp4',
  webm: 'webm',
  mkv: 'mkv',
}

/**
 * Cast format of a video whose URL has no known extension.
 *
 * @remarks `/media/music/:id/video` relays the stored AnimeThemes files, all
 * WebM; a URL with a known extension keeps its own type through
 * {@link VIDEO_CAST_FORMATS}.
 */
export const DEFAULT_VIDEO_CAST_FORMAT = 'webm'
