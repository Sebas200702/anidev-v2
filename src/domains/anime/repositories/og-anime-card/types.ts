/**
 * Row types of the Open Graph anime card query.
 *
 * @module domains/anime/repositories/og-anime-card/types
 */

/** The columns a card draws, with its genre and studio names. */
export type OgAnimeCardRow = {
  title: string
  type: string | null
  status: string | null
  season: string | null
  year: number | null
  episodes: number | null
  score: number | null
  rank: number | null
  rating: string | null
  source: string | null
  genres: string[]
  studios: string[]
}
