/**
 * Resolves the facet slugs of a composed search URL to catalog values.
 *
 * @module domains/search/services/search-facets/service
 * @remarks
 * URLs carry slugs (`slice-of-life`, `currently-publishing`); catalogs store
 * names (`Slice of Life`, `currently_publishing`). A slug that is not in its
 * catalog's vocabulary makes the whole state unresolvable, and the route
 * answers 404, so crawlers cannot mint junk facet pages.
 */
import { popularGenresCache } from '@search/cache/search-facets'
import { SEARCH_HIDDEN_GENRES } from '@search/constants'
import type { SearchUrlState } from '@search/utils/search-url'
import { searchFacetsRepository } from '@search/repositories/search-facets'
import { resolveCompanyNames } from './company-names'
import {
  ANIME_VOCABULARIES,
  demographicVocabulary,
  genreVocabulary,
  LANGUAGE_VOCABULARIES,
  MANGA_VOCABULARIES,
  resetVocabularies,
  type Vocabulary,
  type VocabularySource,
} from './vocabularies'

/** Catalog values for the facets of a state; absent keys are unfiltered. */
export interface ResolvedFacets {
  genre?: string[]
  status?: string[]
  type?: string[]
  demographic?: string[]
  language?: string[]
  /** Studio names, in the order of `state.producer` (`Studio #id` when unknown). */
  producer?: string[]
  /** Magazine names, in the order of `state.magazine`. */
  magazine?: string[]
}

export type ResolveFacetsResult =
  | { ok: true; filters: ResolvedFacets }
  | { ok: false }

type Requested = [keyof ResolvedFacets, string[] | undefined, VocabularySource]

const lookup = (
  slugs: readonly string[],
  vocabulary: Vocabulary
): string[] | null => {
  const names = slugs.map((slug) => vocabulary.get(slug))
  return names.every((name): name is string => !!name) ? names : null
}

/** Slug facets of `state` that need a vocabulary, per catalog. */
const getRequestedFacets = (state: SearchUrlState): Requested[] => {
  if (state.type === 'anime' || state.type === 'manga') {
    const vocabularies =
      state.type === 'anime' ? ANIME_VOCABULARIES : MANGA_VOCABULARIES
    return [
      ['status', state.status, vocabularies.status],
      ['type', state.format, vocabularies.type],
      ['genre', state.genre, vocabularies.genre],
      ['demographic', state.demo, vocabularies.demographic],
    ]
  }
  if (state.type === 'characters' || state.type === 'staff') {
    return [['language', state.lang, LANGUAGE_VOCABULARIES.language]]
  }
  return []
}

/**
 * Facet vocabularies and slug resolution of the search page.
 *
 * @see {@link countFilterOptions} for the per-option counts
 */
export const searchFacetsService = {
  /**
   * Maps the state's slug facets to stored names for its catalog.
   *
   * @returns `{ ok: false }` when any slug is unknown to its vocabulary
   * @throws {InfraError} When a database vocabulary cannot be read
   */
  async resolve(state: SearchUrlState): Promise<ResolveFacetsResult> {
    const filters: ResolvedFacets = {}
    for (const [key, slugs, getVocabulary] of getRequestedFacets(state)) {
      if (!slugs?.length) continue
      const names = lookup(slugs, await getVocabulary())
      if (!names) return { ok: false }
      filters[key] = names
    }
    await resolveCompanyNames(state, filters)
    return { ok: true, filters }
  },

  /** Anime-only alias of {@link searchFacetsService.resolve}. */
  resolveAnime(state: SearchUrlState): Promise<ResolveFacetsResult> {
    return searchFacetsService.resolve({ ...state, type: 'anime' })
  },

  /**
   * Genre names for the filter sidebar and landing, sorted A–Z and
   * de-duplicated, adult genres left out.
   *
   * @throws {InfraError} When the genre vocabulary cannot be read
   */
  async listGenres(): Promise<string[]> {
    return [...(await genreVocabulary()).values()]
      .filter((name) => !SEARCH_HIDDEN_GENRES.includes(name))
      .sort((a, b) => a.localeCompare(b))
  },

  /**
   * The `limit` anime genres with most titles, with their counts, adult
   * genres left out (landing tiles); cached for a day.
   *
   * @throws {InfraError} When the counts cannot be read
   */
  async listPopularGenres(
    limit: number
  ): Promise<{ name: string; count: number }[]> {
    const { value } = await popularGenresCache.wrapStale(limit, () =>
      searchFacetsRepository.listPopularGenres(limit, SEARCH_HIDDEN_GENRES)
    )
    return value
  },

  /**
   * Demographic names for the filter panel, sorted A–Z.
   *
   * @throws {InfraError} When the demographic vocabulary cannot be read
   */
  async listDemographics(): Promise<string[]> {
    return [...(await demographicVocabulary()).values()].sort((a, b) =>
      a.localeCompare(b)
    )
  },

  /** Drops the memoized vocabularies (tests). */
  resetVocabulary(): void {
    resetVocabularies()
  },
}
