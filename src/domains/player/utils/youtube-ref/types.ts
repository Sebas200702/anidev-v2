/**
 * Types for YouTube reference parsing.
 *
 * @module domains/player/utils/youtube-ref/types
 */

/** A parsed YouTube link. */
export interface YouTubeRef {
  id: string
  startSeconds: number
  isShort: boolean
}
