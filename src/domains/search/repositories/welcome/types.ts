/**
 * Rows of the product landing queries.
 *
 * @module domains/search/repositories/welcome/types
 */
import type { AnimeThemeDB } from '@music/types/music-db-types'

/** The manga one anime adapts. */
export interface WelcomeMangaRow {
  animeId: number
  malId: number
  title: string
  year: number | null
  volumes: number | null
}

export type WelcomeThemeRow = AnimeThemeDB & { animeId: number }
