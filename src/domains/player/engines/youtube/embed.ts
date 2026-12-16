/**
 * Embed URL builder for the YouTube nocookie iframe.
 *
 * @module domains/player/engines/youtube/embed
 */
import { YOUTUBE_EMBED_PARAMS, YOUTUBE_EMBED_URL } from './constants'

/**
 * Builds the embed URL.
 *
 * @param youtubeId - Video id.
 * @param origin - Our own origin, required by the embed for `postMessage`.
 * @param startSeconds - Optional start offset.
 */
export const buildEmbedUrl = (
  youtubeId: string,
  origin: string,
  startSeconds: number
): string => {
  const params = new URLSearchParams({ ...YOUTUBE_EMBED_PARAMS, origin })
  if (startSeconds > 0) params.set('start', String(Math.floor(startSeconds)))
  return `${YOUTUBE_EMBED_URL}/${youtubeId}?${params}`
}
