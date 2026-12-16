/**
 * Types of the Open Graph anime card service.
 *
 * @module domains/anime/services/og-anime-card/types
 */
import type { AnimeFullDetails } from '@anime/types'

/** The anime fields a card prints (same defaults as the full payload). */
export type OgAnimeCard = Pick<
  AnimeFullDetails,
  | 'title'
  | 'type'
  | 'status'
  | 'season'
  | 'year'
  | 'episodes'
  | 'score'
  | 'rank'
  | 'rating'
  | 'source'
> & {
  genres: string[]
  /** Studio names (producers with the `studio` role). */
  studios: string[]
  /** Openings and endings; only loaded for the music tab. */
  music?: AnimeFullDetails['music']
}
