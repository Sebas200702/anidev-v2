/**
 * Rows of the anime landing queries.
 *
 * @module domains/anime/repositories/anime-landing/types
 */

export interface AiringRow {
  malId: number
  title: string
  type: string | null
  score: number | null
  broadcastDay: string | null
  broadcastTime: string | null
}

export interface GenreRow {
  name: string
  count: number
  artId: number | null
}

export interface FormatRow {
  name: string
  count: number
}

export interface StudioRow {
  malId: number
  name: string
  hasLogo: boolean
}

export interface FeatureRow {
  malId: number
  title: string
  type: string | null
  episodes: number | null
  broadcastDay: string | null
  studio: string | null
}

export interface PickRow {
  malId: number
  genres: string[]
  synopsis: string | null
}

export interface EpisodeRow {
  animeId: number
  number: number
  id: number
  title: string
}
