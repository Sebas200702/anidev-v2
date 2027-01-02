/**
 * Constants of the casting module.
 *
 * @module domains/player/cast/constants
 */

/** Google Cast Web Sender SDK; loaded only when the user presses cast. */
export const CAST_SDK_URL =
  'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1'

/** Application id of Google's Default Media Receiver. */
export const DEFAULT_RECEIVER_APP_ID = 'CC1AD845'

/** Seconds the SDK may take to report it is ready. */
export const CAST_SDK_TIMEOUT_MS = 10_000

/** Receiver content types by source format. */
export const CONTENT_TYPES: Readonly<Record<string, string>> = {
  hls: 'application/x-mpegURL',
  m3u8: 'application/x-mpegURL',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mkv: 'video/x-matroska',
  audio: 'audio/mpeg',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  opus: 'audio/ogg',
  m4a: 'audio/mp4',
  aac: 'audio/mp4',
  flac: 'audio/flac',
  'audio-webm': 'audio/webm',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  /** Image whose extension is unknown (manga pages behind a proxy). */
  image: 'image/jpeg',
}

/** Content type used when the format is not listed. */
export const FALLBACK_CONTENT_TYPE = 'video/mp4'

/** Hosts a TV on the network can never reach. */
export const UNREACHABLE_HOSTS =
  /^(localhost|0\.0\.0\.0|127\.\d+\.\d+\.\d+|\[?::1\]?)$/

/** Content type of the subtitle tracks sent to the receiver. */
export const TEXT_TRACK_CONTENT_TYPE = 'text/vtt'

/** Seconds from the end within which an idle receiver counts as finished. */
export const END_TOLERANCE = 2

/** `chrome.cast.media.IdleReason` values the adapter reacts to. */
export const IDLE_FINISHED = 'FINISHED'
export const IDLE_ERROR = 'ERROR'
