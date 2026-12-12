/**
 * Builds trailer queue items and reads pasted YouTube links.
 *
 * @module domains/player/utils/trailer-item/util
 */
import type { PlaybackStatus, TrailerItem } from '@player/types'
import { getYouTubePosterUrls } from '@player/utils/youtube-poster'
import { parseYouTubeRef } from '@player/utils/youtube-ref'
import { YOUTUBE_WATCH_URL } from './constants'
import type { TrailerInput, TrailerLinkFeedback } from './types'

let counter = 0

const createUid = (): string =>
  globalThis.crypto?.randomUUID?.() ??
  `trailer-${Date.now().toString(36)}-${(counter++).toString(36)}`

/** Creates a queue item for a YouTube trailer. */
export const createTrailerItem = (input: TrailerInput): TrailerItem => ({
  uid: createUid(),
  kind: 'trailer',
  resourceId: `trailer:${input.youtubeId}`,
  title: input.title,
  subtitle: input.subtitle,
  artworkUrl: input.artworkUrl,
  durationSeconds: input.durationSeconds,
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: {
    youtubeId: input.youtubeId,
    startSeconds: input.startSeconds || undefined,
  },
})

/** Describes what a pasted link is, for the field's inline feedback. */
export const getTrailerLinkFeedback = (input: string): TrailerLinkFeedback => {
  if (!input.trim()) return { status: 'empty' }
  const ref = parseYouTubeRef(input)
  if (!ref) return { status: 'invalid' }
  let isList = false
  try {
    isList = new URL(input.trim()).searchParams.has('list')
  } catch {
    // parseYouTubeRef already accepted the link; keep the default.
  }
  return { status: 'valid', ref, isList }
}

/**
 * Poster to show over the hidden frame.
 *
 * @param item - The trailer
 * @param isConnected - Whether the embed was already opened. Before that the
 * only allowed poster is our own artwork, so nothing reaches YouTube.
 */
export const getTrailerPoster = (
  item: TrailerItem,
  isConnected: boolean
): string | undefined => {
  if (item.artworkUrl) return item.artworkUrl
  return isConnected
    ? getYouTubePosterUrls(item.payload.youtubeId).primary
    : undefined
}

/**
 * Whether the embed was already opened for the current trailer.
 *
 * @remarks
 * It is opened by the first play, so a paused trailer at 0:00 has not talked
 * to YouTube yet.
 */
export const isTrailerConnected = (
  status: PlaybackStatus,
  position: number
): boolean => status !== 'idle' && (status !== 'paused' || position > 0)

/** Link to the video on YouTube, starting at `seconds`. */
export const buildYouTubeWatchUrl = (id: string, seconds: number): string => {
  const url = new URL(YOUTUBE_WATCH_URL)
  url.searchParams.set('v', id)
  const start = Math.floor(seconds)
  if (start > 0) url.searchParams.set('t', `${start}s`)
  return url.toString()
}
