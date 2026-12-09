/**
 * Resolves URL facet slugs back to the names the catalog stores.
 *
 * @module domains/search/services/search-facets/service
 * @remarks
 * An unknown slug makes the whole state unresolvable: the route answers 404,
 * so crawlers cannot mint infinite junk URLs (`genre-asdf`).
 */
import { ANIME_STATUSES } from '@anime/constants'
import {
  SEARCH_ANIME_FORMATS,
  SEARCH_GENRE_VOCABULARY_TTL_MS,
} from '@search/constants'
import { searchFacetsRepository } from '@search/repositories/search-facets'
import { slugify, type SearchUrlState } from '@search/utils/search-url'

/** Anime list filters a resolved state contributes. */
export interface ResolvedAnimeFacets {
  genre?: string[]
  status?: string[]
  type?: string[]
}

export type ResolveFacetsResult =
  | { ok: true; filters: ResolvedAnimeFacets }
  | { ok: false }

const toVocabulary = (names: readonly string[]) =>
  new Map(names.map((name) => [slugify(name), name]))

const STATUS_VOCABULARY = toVocabulary(ANIME_STATUSES)
const FORMAT_VOCABULARY = toVocabulary(SEARCH_ANIME_FORMATS)

let genreVocabulary: { map: Map<string, string>; expiresAt: number } | null =
  null

const getGenreVocabulary = async () => {
  if (genreVocabulary && genreVocabulary.expiresAt > Date.now()) {
    return genreVocabulary.map
  }
  const map = toVocabulary(await searchFacetsRepository.listGenreNames())
  genreVocabulary = {
    map,
    expiresAt: Date.now() + SEARCH_GENRE_VOCABULARY_TTL_MS,
  }
  return map
}

const lookup = (
  slugs: readonly string[],
  vocabulary: Map<string, string>
): string[] | null => {
  const names = slugs.map((slug) => vocabulary.get(slug))
  return names.every((name): name is string => !!name) ? names : null
}

export const searchFacetsService = {
  /**
   * Maps the state's genre/status/format slugs to stored names.
   *
   * @throws {InfraError} When the genre vocabulary cannot be read
   */
  async resolveAnime(state: SearchUrlState): Promise<ResolveFacetsResult> {
    const filters: ResolvedAnimeFacets = {}
    const requested = [
      ['status', state.status, () => Promise.resolve(STATUS_VOCABULARY)],
      ['type', state.format, () => Promise.resolve(FORMAT_VOCABULARY)],
      ['genre', state.genre, getGenreVocabulary],
    ] as const

    for (const [key, slugs, getVocabulary] of requested) {
      if (!slugs.length) continue
      const names = lookup(slugs, await getVocabulary())
      if (!names) return { ok: false }
      filters[key] = names
    }
    return { ok: true, filters }
  },

  /**
   * Genre names for the filter sidebar, sorted A–Z and de-duplicated.
   *
   * @throws {InfraError} When the genre vocabulary cannot be read
   */
  async listGenres(): Promise<string[]> {
    return [...(await getGenreVocabulary()).values()].sort((a, b) =>
      a.localeCompare(b)
    )
  },

  /** Drops the memoized genre vocabulary (tests). */
  resetVocabulary(): void {
    genreVocabulary = null
  },
}
