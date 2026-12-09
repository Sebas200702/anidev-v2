/**
 * Maps the pre-composed query-string contract onto a {@link SearchUrlState}.
 *
 * @module domains/search/utils/search-url/legacy
 */
import {
  animeSortFields,
  isProducerIdsInRange,
  MAX_UPCOMING_YEARS,
  PRODUCER_IDS_PATTERN,
} from '@anime/constants'
import {
  CATALOG_SEARCH_TYPES,
  SEARCH_MAX_FACET_VALUES,
  SEARCH_MAX_PAGE,
  SEARCH_QUERY_MAX_LENGTH,
  SEARCH_SEASONS,
} from '@search/constants'
import { normalizeFacet, slugify } from './slug'
import type { SearchType, SearchUrlState } from './types'

const isOneOf = <T extends string>(
  list: readonly T[],
  value: string | null | undefined
): value is T => !!value && (list as readonly string[]).includes(value)

const numberIn = (value: string | null, min: number, max: number) => {
  if (value === null || value.trim() === '') return undefined
  const number = Number(value)
  return Number.isFinite(number) && number >= min && number <= max
    ? number
    : undefined
}

const producersFrom = (value: string | null): number[] | undefined => {
  if (!value || !PRODUCER_IDS_PATTERN.test(value)) return undefined
  if (!isProducerIdsInRange(value)) return undefined
  const ids = [...new Set(value.split(',').map(Number))]
  return ids.length <= SEARCH_MAX_FACET_VALUES
    ? ids.sort((a, b) => a - b)
    : undefined
}

const facetFrom = (params: URLSearchParams, key: string, skip?: string) =>
  normalizeFacet(
    params
      .getAll(key)
      .flatMap((value) => value.split(','))
      .filter((value) => value !== skip)
  ).slice(0, SEARCH_MAX_FACET_VALUES)

/**
 * Reads `?query=&genre=&status=…` (old links, the header form) and
 * `?q=&type=` into a valid state. Invalid values are dropped, never thrown.
 *
 * @remarks
 * `type` is ambiguous: a catalog name picks the catalog, anything else is the
 * old anime *format* filter (`?type=TV`). `format` is the unambiguous spelling
 * the search form uses.
 */
export const legacyQueryToSearchState = (
  params: URLSearchParams
): SearchUrlState => {
  const rawType = params.get('type')?.toLowerCase() ?? null
  const type: SearchType = isOneOf(CATALOG_SEARCH_TYPES, rawType)
    ? rawType
    : 'anime'
  const rawQuery = (params.get('q') ?? params.get('query') ?? '').trim()
  const slug = slugify(rawQuery)
  const q =
    slug && slug.length <= SEARCH_QUERY_MAX_LENGTH
      ? slug.replaceAll('-', ' ')
      : undefined
  const page = numberIn(params.get('page'), 1, SEARCH_MAX_PAGE)

  const state: SearchUrlState = {
    type,
    q,
    genre: [],
    status: [],
    format: [],
    page: page ? Math.trunc(page) : 1,
  }
  if (type !== 'anime') return state

  const sort = params.get('sort')
  const season = params.get('season')?.toLowerCase()
  const year = numberIn(
    params.get('year'),
    1900,
    new Date().getFullYear() + MAX_UPCOMING_YEARS
  )
  return {
    ...state,
    genre: facetFrom(params, 'genre'),
    status: facetFrom(params, 'status'),
    format: normalizeFacet([
      ...facetFrom(params, 'format'),
      ...(isOneOf(CATALOG_SEARCH_TYPES, rawType)
        ? []
        : facetFrom(params, 'type')),
    ]).slice(0, SEARCH_MAX_FACET_VALUES),
    producer: producersFrom(params.get('producer')),
    year: year === undefined ? undefined : Math.trunc(year),
    season: isOneOf(SEARCH_SEASONS, season) ? season : undefined,
    scoreMin: numberIn(params.get('scoreMin'), 0, 10),
    sort:
      isOneOf(animeSortFields, sort) && (sort !== 'relevance' || q)
        ? sort
        : undefined,
  }
}
