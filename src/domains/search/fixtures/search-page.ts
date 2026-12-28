/**
 * Bootstrap fixtures for the search page views (top result, landing, all).
 *
 * @module domains/search/fixtures/search-page
 * @remarks
 * Typed as the domain types so a schema change breaks the build here first.
 * Used by the showcase only — never by a component.
 */
import type { TopResultView } from '@search/components/search-top-result'
import type { CatalogSearchAllGroup } from '@search/schemas'
import type { LandingView } from '@search/services/search-page'
import { searchCharacterCardFixture } from './search-character-card'
import { searchAnimeFixture } from './search-state'

/** The approved anime top result. */
export const searchTopResultFixture: TopResultView = {
  label: 'Top match',
  why: 'Anime · best match',
  title: 'Frieren: Beyond Journey’s End',
  subtitle: 'Sousou no Frieren',
  href: '/anime/52991/sousou-no-frieren',
  imageUrl: '/placeholder.webp',
  shape: 'poster',
  backdropUrl: '/placeholder.webp',
  status: 'Finished Airing',
  facts: [
    ['Season', 'Fall 2023'],
    ['Episodes', '28 × 25 min'],
    ['Studio', 'Madhouse'],
    ['Aired', 'Sep ’23 → Mar ’24'],
  ],
  synopsis:
    'During their decade-long quest to defeat the Demon King, the members of the hero’s party forge bonds through adventures and battles.',
  tags: ['Adventure', 'Drama', 'Fantasy'],
  metric: { value: '9.24', note: '#1 RANKED', isScore: true },
  actions: [
    { label: 'Open', href: '/anime/52991/sousou-no-frieren' },
    { label: 'Characters', href: '/search/characters/q-frieren' },
  ],
}

/** A landing with every part filled. */
export const searchLandingFixture: LandingView = {
  trending: [
    { type: 'anime', query: 'frieren', href: '/search/anime/q-frieren' },
    { type: 'music', query: 'yoasobi', href: '/search/music/q-yoasobi' },
  ],
  recents: [{ scope: 'staff', query: 'tanezaki' }],
  topAnime: [],
  counts: [
    { type: 'anime', total: 30561, art: [] },
    { type: 'manga', total: 70858, art: [] },
    { type: 'music', total: 29037, art: [] },
    { type: 'characters', total: null, art: [] },
  ],
  genres: [
    { name: 'Comedy', count: 8114 },
    { name: 'Fantasy', count: 6412 },
    { name: 'Action', count: 5112 },
    { name: 'Adventure', count: 4666 },
  ],
}

/** All-page groups: anime and characters with matches, the rest empty. */
export const searchAllGroupsFixture: CatalogSearchAllGroup[] = [
  {
    type: 'anime',
    // Plain anime cards stand in for search cards: the grid reads the same fields.
    list: searchAnimeFixture as never,
    total: searchAnimeFixture.length,
    error: false,
  },
  { type: 'manga', list: [], total: 0, error: false },
  {
    type: 'characters',
    list: [searchCharacterCardFixture],
    total: 1,
    error: false,
  },
  { type: 'studios', list: [], total: 0, error: false },
]
