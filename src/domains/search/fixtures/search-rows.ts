/**
 * Bootstrap fixtures for the non-anime result cards, one per layout.
 *
 * @module domains/search/fixtures/search-rows
 * @remarks
 * Shaped like the rows `mapSearchResultRows` builds from the quick-search
 * mappers. Used by the showcase only — never by a component.
 */
import type { SearchResultRow } from '@search/mappers/search-result-row'

/** A manga hit (book cover card). */
export const searchBookRowFixture: SearchResultRow = {
  key: 'manga-126287',
  id: 'manga-126287',
  type: 'manga',
  title: 'Sousou no Frieren',
  meta: 'MANGA · 2020 · 147 CH · 15 VOL',
  status: 'On Hiatus',
  score: '8.87',
  imageUrl: '/placeholder.webp',
  thumb: 'book',
  isRound: false,
}

/** A music hit (song card). */
export const searchSongRowFixture: SearchResultRow = {
  key: 'music-1',
  id: 'music-1',
  type: 'music',
  title: 'Yuusha',
  subtitle: 'YOASOBI',
  meta: 'Sousou no Frieren',
  badge: 'OP',
  imageUrl: '/placeholder.webp',
  thumb: 'square',
  streams: [
    { provider: 'spotify', url: 'https://open.spotify.com/' },
    { provider: 'apple', url: 'https://music.apple.com/' },
  ],
  href: '/anime/52991/sousou-no-frieren',
  isRound: false,
}

/** A staff hit (round portrait). */
export const searchPersonRowFixture: SearchResultRow = {
  key: 'staff-1',
  id: 'staff-1',
  type: 'staff',
  title: 'Atsumi Tanezaki',
  subtitle: 'Tanezaki, Atsumi',
  meta: '185 ROLES · B. 1990-09-27',
  tag: 'VOICE ACTOR',
  imageUrl: '/placeholder.webp',
  thumb: 'round',
  isRound: true,
}

/** A studio hit (list row). */
export const searchCompanyRowFixture: SearchResultRow = {
  key: 'studios-11',
  id: 'studios-11',
  type: 'studios',
  title: 'Madhouse',
  meta: 'EST. OCT 17, 1972 · 384 TITLES',
  tag: 'STUDIO',
  thumb: 'square',
  href: '/search/anime/producer-11',
  isRound: false,
}
