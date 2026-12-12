/**
 * Poster URL helper for the YouTube facade.
 *
 * @module domains/player/utils/youtube-poster/util
 */
import { YOUTUBE_POSTER_HOST } from './constants'

/**
 * Builds the poster candidates for a video.
 *
 * @remarks
 * `maxresdefault` does not exist for every video: the caller falls back to
 * `hqdefault` when the image fails to load or comes back as the 120x90
 * placeholder.
 */
export const getYouTubePosterUrls = (
  id: string
): { primary: string; fallback: string } => ({
  primary: `${YOUTUBE_POSTER_HOST}/${id}/maxresdefault.jpg`,
  fallback: `${YOUTUBE_POSTER_HOST}/${id}/hqdefault.jpg`,
})
