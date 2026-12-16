/**
 * Per-catalog keys, closed vocabularies and sorts of the search-URL codec.
 *
 * @module domains/search/constants/url-facets
 */
import { MUSIC_STREAM_PROVIDERS } from '@music/constants'
import type { SEARCH_PAGE_TYPES, SEARCH_URL_KEYS } from './catalog'

/** Segment key of a composed search URL. */
type SearchUrlKey = (typeof SEARCH_URL_KEYS)[number]

/** Page type of a composed search URL. */
type SearchPageType = (typeof SEARCH_PAGE_TYPES)[number]

/**
 * Keys each page type filters on. `all` takes a query only; every catalog
 * takes `q`, `sort` and `page`, plus the facets its data can back.
 */
export const SEARCH_KEYS_BY_TYPE: Record<
  SearchPageType,
  readonly SearchUrlKey[]
> = {
  all: ['q'],
  anime: [
    'q',
    'genre',
    'status',
    'format',
    'demo',
    'producer',
    'year',
    'from',
    'to',
    'season',
    'score',
    'sort',
    'page',
  ],
  manga: [
    'q',
    'genre',
    'status',
    'format',
    'demo',
    'magazine',
    'year',
    'from',
    'to',
    'score',
    'sort',
    'page',
  ],
  music: ['q', 'format', 'listen', 'year', 'from', 'to', 'sort', 'page'],
  characters: ['q', 'role', 'lang', 'sort', 'page'],
  artists: ['q', 'format', 'listen', 'min', 'sort', 'page'],
  staff: ['q', 'kind', 'lang', 'decade', 'sort', 'page'],
  studios: ['q', 'role', 'decade', 'min', 'sort', 'page'],
  magazines: ['q', 'status', 'min', 'sort', 'page'],
}

/**
 * Closed vocabularies the codec checks itself (slugs). Facets missing here
 * (genres, anime/manga formats and statuses, demographics, languages)
 * are resolved against the catalog by the page route.
 */
export const SEARCH_CLOSED_FACETS: Partial<
  Record<SearchPageType, Partial<Record<SearchUrlKey, readonly string[]>>>
> = {
  music: { format: ['op', 'ed'], listen: MUSIC_STREAM_PROVIDERS },
  artists: { format: ['op', 'ed'], listen: MUSIC_STREAM_PROVIDERS },
  characters: { role: ['main', 'supporting'] },
  staff: { kind: ['voice-actor', 'staff'] },
  studios: { role: ['studio', 'producer', 'licensor'] },
  magazines: { status: ['publishing'] },
}

/** `sort-<field>` values each catalog accepts (`relevance` needs a query). */
export const SEARCH_SORTS_BY_TYPE: Record<SearchPageType, readonly string[]> = {
  all: [],
  anime: ['relevance', 'score', 'popularity', 'year', 'title'],
  manga: ['relevance', 'score', 'popularity', 'year', 'title'],
  music: ['relevance', 'popularity', 'year', 'title'],
  characters: ['relevance', 'favorites', 'name'],
  artists: ['relevance', 'songs', 'name'],
  staff: ['relevance', 'favorites', 'name'],
  studios: ['relevance', 'titles', 'name', 'established'],
  magazines: ['relevance', 'titles', 'name'],
}

/** Largest `min-<n>` (minimum titles or songs) a composed URL may carry. */
export const SEARCH_MAX_MIN_COUNT = 1000

/** Earliest decade a `decade-<year>` segment may name. */
export const SEARCH_MIN_DECADE = 1900
