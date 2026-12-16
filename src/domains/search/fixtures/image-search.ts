/**
 * Bootstrap fixtures for the image-search results (showcase only).
 *
 * @module domains/search/fixtures/image-search
 * @remarks
 * Typed as the schema's `ImageSearchResult`, so a contract change breaks the
 * build here first. Never used by a component.
 */
import type {
  ImageSearchCandidateGroup,
  ImageSearchResult,
} from '@search/schemas/image-search-schema'

type Card = ImageSearchResult['results'][number]

const card = (
  overrides: Partial<Card> & Pick<Card, 'malId' | 'title'>
): Card => ({
  year: 2023,
  status: 'Finished Airing',
  score: 9.24,
  type: 'TV',
  imageUrl: '/placeholder.webp',
  smallImageUrl: '/placeholder.webp',
  altImageText: overrides.title,
  season: 'fall',
  episodes: 28,
  rank: 1,
  titleEnglish: null,
  studio: 'Madhouse',
  ...overrides,
})

const frieren = card({
  malId: 52991,
  title: 'Sousou no Frieren',
  titleEnglish: 'Frieren: Beyond Journey’s End',
})

const baseResult: ImageSearchResult = {
  layer: 'hash',
  confident: true,
  layersTried: ['hash'],
  results: [frieren],
  traceMoe: null,
  detections: [],
  llmHint: null,
  matchType: 'exact_match',
  feedbackToken: 'showcase-token',
}

/** One confident catalog match, with the confirm / reject buttons. */
export const imageSearchConfidentFixture: ImageSearchResult = baseResult

/** A scene match with trace.moe evidence and a character detection. */
export const imageSearchSceneFixture: ImageSearchResult = {
  ...baseResult,
  layer: 'trace_moe',
  layersTried: ['hash', 'trace_moe'],
  matchType: undefined,
  traceMoe: {
    anilistId: 154587,
    episode: 7,
    from: 612,
    to: 618,
    similarity: 0.97,
    filename: 'frieren-07.mkv',
    videoUrl: null,
    imageUrl: null,
  },
  detections: [
    {
      box: [0, 0, 10, 10],
      notConfident: false,
      characters: [{ work: 'Sousou no Frieren', character: 'Frieren' }],
    },
  ],
}

/** Own scene index answered: anime + episode 5 at 12:34 (S21). */
export const imageSearchSceneIndexFixture: ImageSearchResult = {
  ...baseResult,
  layer: 'scene',
  layersTried: ['hash', 'scene'],
  matchType: undefined,
  scene: {
    malId: 52991,
    episode: 5,
    from: 752,
    to: 756,
    at: 754,
    similarity: 0.953,
  },
}

const candidateGroups: ImageSearchCandidateGroup[] = [
  {
    franchise: 'Fullmetal Alchemist',
    results: [
      card({
        malId: 5114,
        title: 'Fullmetal Alchemist: Brotherhood',
        year: 2009,
        score: 9.1,
        studio: 'Bones',
        episodes: 64,
        season: 'spring',
      }),
      card({
        malId: 121,
        title: 'Fullmetal Alchemist',
        year: 2003,
        score: 8.11,
        studio: 'Bones',
        episodes: 51,
        season: 'fall',
        rank: 190,
      }),
    ],
  },
  {
    franchise: 'Hagane no Renkinjutsushi',
    results: [
      card({
        malId: 430,
        title: 'Fullmetal Alchemist: The Movie - Conqueror of Shamballa',
        type: 'Movie',
        year: 2005,
        score: 7.5,
        episodes: 1,
        season: null,
        rank: 1530,
      }),
    ],
  },
]

/** Hash layer matched several anime: grouped by franchise, not confident. */
export const imageSearchCandidatesFixture: ImageSearchResult = {
  ...baseResult,
  confident: false,
  matchType: 'perceptual_match',
  results: candidateGroups.flatMap((group) => group.results),
  candidateGroups,
}

/** Every layer answered with nothing. */
export const imageSearchNoMatchFixture: ImageSearchResult = {
  ...baseResult,
  layer: 'none',
  confident: false,
  layersTried: ['hash', 'trace_moe', 'animetrace', 'vision_llm'],
  results: [],
  matchType: undefined,
  feedbackToken: undefined,
}
