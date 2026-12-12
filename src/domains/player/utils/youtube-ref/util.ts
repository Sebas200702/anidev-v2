/**
 * Parses arbitrary YouTube links into a video id and start time.
 *
 * @module domains/player/utils/youtube-ref/util
 */
import {
  START_TIME_PATTERN,
  YOUTUBE_HOSTS,
  YOUTUBE_ID_PATTERN,
  YOUTUBE_ID_PREFIXES,
  YOUTUBE_SHORT_HOST,
} from './constants'
import type { YouTubeRef } from './types'

const SECONDS_PER_MINUTE = 60
const SECONDS_PER_HOUR = 3600

const parseStartTime = (value: string | null): number => {
  if (!value) return 0
  const match = START_TIME_PATTERN.exec(value)
  if (!match) return 0
  const [, hours = '0', minutes = '0', seconds = '0'] = match
  return (
    Number(hours) * SECONDS_PER_HOUR +
    Number(minutes) * SECONDS_PER_MINUTE +
    Number(seconds)
  )
}

const toUrl = (input: string): URL | undefined => {
  try {
    return new URL(input.trim())
  } catch {
    return undefined
  }
}

const readId = (url: URL): { id?: string; isShort: boolean } => {
  const segments = url.pathname.split('/').filter(Boolean)
  if (url.hostname === YOUTUBE_SHORT_HOST)
    return { id: segments[0], isShort: false }
  if (!YOUTUBE_HOSTS.has(url.hostname)) return { isShort: false }
  const [first, second] = segments
  if (first === 'watch')
    return { id: url.searchParams.get('v') ?? undefined, isShort: false }
  if (first && YOUTUBE_ID_PREFIXES.includes(first)) {
    return { id: second, isShort: first === 'shorts' }
  }
  return { isShort: false }
}

/**
 * Extracts the video id, start time and Shorts flag from a YouTube link.
 *
 * @param input - Any `youtu.be`, `watch?v=`, `shorts/` or `embed/` link.
 * @returns The parsed reference, or `undefined` when it is not a video link.
 */
export const parseYouTubeRef = (input: string): YouTubeRef | undefined => {
  const url = toUrl(input)
  if (!url) return undefined
  const { id, isShort } = readId(url)
  if (!id || !YOUTUBE_ID_PATTERN.test(id)) return undefined
  const start = url.searchParams.get('t') ?? url.searchParams.get('start')
  return { id, startSeconds: parseStartTime(start), isShort }
}
