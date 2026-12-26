/**
 * Rows of the music landing queries.
 *
 * @module domains/music/repositories/music-landing/types
 */

export interface IdRow {
  id: number
}

export interface AnimeThemeRow {
  animeId: number
  title: string
  total: number
  id: number
  type: 'OP' | 'ED'
  number: number
}

export interface YearRow {
  year: number
  total: number
  leadId: number | null
}
