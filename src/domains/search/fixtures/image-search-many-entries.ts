/**
 * Bootstrap fixture of a franchise with many movies and OVAs (S26), showcase
 * and tests only.
 *
 * @module domains/search/fixtures/image-search-many-entries
 * @remarks
 * A One Piece-like watch order: one TV series plus eleven movies / OVAs, the
 * case the result page summarizes behind a single disclosure line.
 */
import type {
  ImageSearchFranchise,
  ImageSearchResult,
} from '@search/schemas/image-search-schema'
import { baseResult } from './image-search'

const primary: ImageSearchResult['results'][number] = {
  malId: 21,
  title: 'One Piece',
  year: 1999,
  status: 'Currently Airing',
  score: 8.73,
  type: 'TV',
  imageUrl: '/placeholder.webp',
  smallImageUrl: '/placeholder.webp',
  altImageText: 'One Piece',
  season: 'fall',
  episodes: null,
  rank: 51,
  titleEnglish: null,
  studio: 'Toei Animation',
}

const extra = (index: number) => ({
  malId: 1000 + index,
  title: `One Piece: Special Feature Number ${index}, With a Long Title`,
  type: index % 3 === 0 ? 'OVA' : 'Movie',
  year: 2000 + index,
  season: null,
  episodes: 1,
  probable: false,
})

/** The franchise of {@link imageSearchManyEntriesFixture}. */
export const imageSearchManyEntriesFranchise: ImageSearchFranchise = {
  name: 'One Piece',
  primary,
  imageEntry: null,
  watchOrder: [
    {
      malId: 21,
      title: 'One Piece',
      type: 'TV',
      year: 1999,
      season: 'fall',
      episodes: null,
      probable: false,
    },
    ...Array.from({ length: 11 }, (_, i) => extra(i + 1)),
  ],
}

/** Franchise answer with one TV entry and eleven movies / OVAs. */
export const imageSearchManyEntriesFixture: ImageSearchResult = {
  ...baseResult,
  layer: 'vision_llm',
  layersTried: ['hash', 'vision_llm'],
  matchType: undefined,
  confident: false,
  results: [primary],
  franchise: imageSearchManyEntriesFranchise,
}
