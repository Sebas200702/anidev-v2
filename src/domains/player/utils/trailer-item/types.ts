/**
 * Types for trailer items and link feedback.
 *
 * @module domains/player/utils/trailer-item/types
 */
import type { YouTubeRef } from '@player/utils/youtube-ref'

/** What a launcher knows about a trailer. */
export interface TrailerInput {
  youtubeId: string
  title: string
  /** Anime title or channel line. */
  subtitle?: string
  /** Own artwork (`/media/...`); the poster never comes from YouTube first. */
  artworkUrl?: string
  startSeconds?: number
  durationSeconds?: number
}

/** Feedback for the link field while the user types. */
export type TrailerLinkFeedback =
  | { status: 'empty' }
  | { status: 'invalid' }
  | { status: 'valid'; ref: YouTubeRef; isList: boolean }
