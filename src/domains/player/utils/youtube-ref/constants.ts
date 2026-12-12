/**
 * Constants for YouTube reference parsing.
 *
 * @module domains/player/utils/youtube-ref/constants
 */

/** Hosts whose links carry a YouTube video id. */
export const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
])

/** Short-link host: the id is the first path segment. */
export const YOUTUBE_SHORT_HOST = 'youtu.be'

/** Path prefixes whose next segment is the video id. */
export const YOUTUBE_ID_PREFIXES = ['embed', 'shorts', 'v', 'live']

/** A YouTube video id is 11 URL-safe base64 characters. */
export const YOUTUBE_ID_PATTERN = /^[\w-]{11}$/

/** Start time written as `1h2m3s`, `90s` or plain seconds. */
export const START_TIME_PATTERN = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/
