/**
 * Slug → stored-name vocabularies of the search page facets.
 *
 * @module domains/search/services/search-facets/vocabularies
 * @remarks
 * Closed lists are built once; the genre and demographic lists come from the
 * database and are memoized for {@link SEARCH_GENRE_VOCABULARY_TTL_MS}.
 */
import { ANIME_STATUSES } from '@anime/constants'
import { PEOPLE_DUB_LANGUAGES } from '@people/constants'
import {
  SEARCH_ANIME_FORMATS,
  SEARCH_GENRE_VOCABULARY_TTL_MS,
  SEARCH_MANGA_FORMATS,
  SEARCH_MANGA_STATUSES,
} from '@search/constants'
import { searchFacetsRepository } from '@search/repositories/search-facets'
import { slugify } from '@search/utils/search-url'

/** Slug → stored name. */
export type Vocabulary = Map<string, string>

/** Async source of one vocabulary. */
export type VocabularySource = () => Promise<Vocabulary>

const toVocabulary = (names: readonly string[]): Vocabulary =>
  new Map(names.map((name) => [slugify(name), name]))

const fixed =
  (names: readonly string[]): VocabularySource =>
  () =>
    Promise.resolve(toVocabulary(names))

const memo = new Map<string, { map: Vocabulary; expiresAt: number }>()

const memoized =
  (key: string, load: () => Promise<string[]>): VocabularySource =>
  async () => {
    const cached = memo.get(key)
    if (cached && cached.expiresAt > Date.now()) return cached.map
    const map = toVocabulary(await load())
    memo.set(key, {
      map,
      expiresAt: Date.now() + SEARCH_GENRE_VOCABULARY_TTL_MS,
    })
    return map
  }

/** Every genre name (shared by anime and manga). */
export const genreVocabulary = memoized('genre', () =>
  searchFacetsRepository.listGenreNames()
)

/** Every demographic name (shared by anime and manga). */
export const demographicVocabulary = memoized('demographic', () =>
  searchFacetsRepository.listDemographicNames()
)

/** Anime vocabularies, keyed by the filter field they resolve. */
export const ANIME_VOCABULARIES = {
  status: fixed(ANIME_STATUSES),
  type: fixed(SEARCH_ANIME_FORMATS),
  genre: genreVocabulary,
  demographic: demographicVocabulary,
} as const

/** Manga vocabularies, keyed by the filter field they resolve. */
export const MANGA_VOCABULARIES = {
  status: fixed(SEARCH_MANGA_STATUSES),
  type: fixed(SEARCH_MANGA_FORMATS),
  genre: genreVocabulary,
  demographic: demographicVocabulary,
} as const

/** Dub languages (characters, staff). */
export const LANGUAGE_VOCABULARIES = {
  language: fixed(PEOPLE_DUB_LANGUAGES),
} as const

/** Drops the memoized database vocabularies (tests). */
export const resetVocabularies = (): void => memo.clear()
