/**
 * Maps raw list query parameters into normalized filter objects.
 *
 * @module domains/anime/mappers/anime-filters/mapper
 */
import type { AnimeFilters, AnimeFiltersParams } from '@anime/types'

/**
 * Coerces a scalar, comma list (`Action,Comedy`) or repeated key into a
 * trimmed, non-empty array for SQL `IN` filters.
 *
 * @internal
 */
const toArray = (
  value: string | string[] | undefined
): string[] | undefined => {
  if (!value) {
    return undefined
  }
  const values = (Array.isArray(value) ? value : [value])
    .flatMap((entry) => entry.split(','))
    .map((entry) => entry.trim())
    .filter(Boolean)
  return values.length > 0 ? values : undefined
}

/**
 * Normalizes request query parameters into repository-ready filters.
 *
 * @param params - Raw query from {@link animeFiltersParamsSchema} (strings / scalars)
 * @returns {@link AnimeFilters} with facet fields as arrays when provided
 *
 * @remarks
 * Used by {@link animeListService} for both repository queries and
 * {@link animeListCache.key} (must stay stable for cache hits).
 *
 * @example
 * ```typescript
 * mapAnimeFilters({ page: 1, limit: 10, genre: 'Action' })
 * // { page: 1, limit: 10, genre: ['Action'], ... }
 * ```
 *
 * @see {@link buildAnimeListFilters}
 */
export const mapAnimeFilters = (params: AnimeFiltersParams): AnimeFilters => {
  return {
    genre: toArray(params.genre),
    demographic: toArray(params.demographic),
    status: toArray(params.status),
    rating: toArray(params.rating),
    type: toArray(params.type),
    year: params.year,
    yearFrom: params.yearFrom,
    yearTo: params.yearTo,
    query: params.query,
    season: params.season,
    scoreMin: params.scoreMin,
    scoreMax: params.scoreMax,
    producer: params.producer?.split(',').map(Number),
    producerRole: params.producerRole,
    sort: params.sort ?? 'score',
    order: params.order ?? 'desc',
    page: params.page,
    limit: params.limit,
  }
}
