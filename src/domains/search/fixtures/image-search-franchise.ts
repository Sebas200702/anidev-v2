/**
 * Bootstrap fixtures of the franchise-first answer (S25), showcase only.
 *
 * @module domains/search/fixtures/image-search-franchise
 * @remarks
 * A Black Clover-like franchise: the image is a key visual of the 2nd season
 * but the answer cannot tell the entry, so the franchise is the answer.
 */
import type {
  ImageSearchFranchise,
  ImageSearchResult,
} from '@search/schemas/image-search-schema'
import { baseResult } from './image-search'

type Card = ImageSearchResult['results'][number]

const card = (
  overrides: Partial<Card> & Pick<Card, 'malId' | 'title'>
): Card => ({
  year: 2017,
  status: 'Finished Airing',
  score: 8.14,
  type: 'TV',
  imageUrl: '/placeholder.webp',
  smallImageUrl: '/placeholder.webp',
  altImageText: overrides.title,
  season: 'fall',
  episodes: 170,
  rank: 480,
  titleEnglish: null,
  studio: 'Pierrot',
  ...overrides,
})

const primary = card({ malId: 34572, title: 'Black Clover' })
const secondSeason = card({
  malId: 61967,
  title: 'Black Clover 2nd Season',
  year: 2026,
  status: 'Currently Airing',
  episodes: null,
  rank: null,
  score: null,
})

const entry = (
  malId: number,
  title: string,
  type: string,
  year: number,
  episodes: number | null,
  probable = false
) => ({ malId, title, type, year, season: null, episodes, probable })

const watchOrder = (probable: number | null) => [
  entry(34572, 'Black Clover', 'TV', 2017, 170, probable === 34572),
  entry(
    40890,
    'Black Clover: Sword of the Wizard King',
    'Movie',
    2023,
    1,
    probable === 40890
  ),
  entry(61967, 'Black Clover 2nd Season', 'TV', 2026, null, probable === 61967),
]

const franchise = (
  imageEntry: ImageSearchFranchise['imageEntry'],
  probable: number | null
): ImageSearchFranchise => ({
  name: 'Black Clover',
  primary,
  imageEntry,
  watchOrder: watchOrder(probable),
})

const base: ImageSearchResult = {
  ...baseResult,
  layer: 'vision_llm',
  layersTried: ['hash', 'vision_llm'],
  matchType: undefined,
}

/**
 * The franchise is known, the entry is not and nothing points at one: no entry
 * is tagged.
 */
export const imageSearchFranchiseUnsureFixture: ImageSearchResult = {
  ...base,
  confident: false,
  results: [primary, secondSeason],
  franchise: franchise(null, null),
}

/** An independent signal (hash cue, grounded choice) points at one entry. */
export const imageSearchFranchiseLikelyFixture: ImageSearchResult = {
  ...base,
  confident: false,
  results: [primary, secondSeason],
  franchise: franchise({ malId: 61967, confident: false }, 61967),
}

/** The franchise answer when the image's entry is known. */
export const imageSearchFranchiseEntryFixture: ImageSearchResult = {
  ...base,
  confident: false,
  results: [primary, secondSeason],
  franchise: franchise({ malId: 61967, confident: true }, 61967),
}

/** Exact answer that is a sequel: result plus the "start with" line. */
export const imageSearchExactSequelFixture: ImageSearchResult = {
  ...base,
  confident: true,
  results: [secondSeason],
  franchise: franchise({ malId: 61967, confident: true }, 61967),
}
