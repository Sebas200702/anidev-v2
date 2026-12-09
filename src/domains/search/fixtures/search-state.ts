/**
 * Fixtures for the search components' showcase entries.
 *
 * @module domains/search/fixtures/search-state
 */
import { animeCardFixture } from '@anime/fixtures'
import type { SearchResultRow } from '@search/mappers/search-result-row'
import type { SearchUrlState } from '@search/utils/search-url'

/** A keyword search with two facets, page 3 — exercises every control. */
export const searchStateFixture: SearchUrlState = {
  type: 'anime',
  q: 'samurai',
  genre: ['action'],
  status: ['finished-airing'],
  format: [],
  scoreMin: 7,
  page: 3,
}

/** Genre names the filter sidebar offers. */
export const searchGenresFixture: readonly string[] = [
  'Action',
  'Adventure',
  'Comedy',
  'Drama',
  'Fantasy',
  'Mystery',
  'Romance',
  'Sci-Fi',
  'Slice of Life',
  'Supernatural',
]

/** Display names for the applied facets of {@link searchStateFixture}. */
export const searchChipLabelsFixture = {
  genre: ['Action'],
  status: ['Finished Airing'],
  format: [],
}

/** Anime hits for the results grid. */
export const searchAnimeFixture = [1, 2, 3, 4].map((id) => ({
  ...animeCardFixture,
  malId: animeCardFixture.malId + id,
}))

/** Non-anime hits for the results list. */
export const searchRowsFixture: SearchResultRow[] = [
  { key: 'manga-1', title: 'Berserk', meta: 'Manga · 1989 · ★ 9.47' },
  { key: 'manga-2', title: 'Vagabond', meta: 'Manga · 1998 · ★ 9.24' },
]
