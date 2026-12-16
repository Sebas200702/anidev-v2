/**
 * Mappers of the Open Graph anime card service.
 *
 * @module domains/anime/services/og-anime-card/helpers
 */
import type { OgAnimeCardRow } from '@anime/repositories/og-anime-card'
import type { AnimeFullDetails } from '@anime/types'
import type { OgAnimeCard } from './types'

/** Card fields of a full payload (already cached by the page). */
export const cardFromFull = (full: AnimeFullDetails): OgAnimeCard => ({
  title: full.title,
  type: full.type,
  status: full.status,
  season: full.season,
  year: full.year,
  episodes: full.episodes,
  score: full.score,
  rank: full.rank,
  rating: full.rating,
  source: full.source,
  genres: full.genres.map(({ name }) => name),
  studios: full.producers
    .filter(({ role }) => role === 'studio')
    .map(({ name }) => name),
  music: full.music,
})

/** Card fields of the narrow row, with the defaults of the full mapper. */
export const cardFromRow = (row: OgAnimeCardRow): OgAnimeCard => ({
  title: row.title,
  type: row.type ?? 'Unknown',
  status: row.status ?? 'Unknown',
  season: row.season ?? null,
  year: row.year ?? 0,
  episodes: row.episodes ?? null,
  score: row.score ?? null,
  rank: row.rank ?? null,
  rating: row.rating ?? null,
  source: row.source ?? null,
  genres: row.genres,
  studios: row.studios,
})
