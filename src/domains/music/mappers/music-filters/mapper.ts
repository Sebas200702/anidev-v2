/**
 * Maps raw list query parameters into normalized filter objects.
 *
 * @module domains/music/mappers/music-filters/mapper
 */
import { MUSIC_TYPE_CODE_BY_LABEL } from '@music/constants'
import type { MusicListFilters, MusicListFiltersParams } from '@music/types'
import { normalizeProviders } from './helpers'

/**
 * Coerces a raw type query value to a database type code.
 *
 * @remarks Unknown values yield `undefined`; the request schema rejects them
 * with `400` before they get here.
 *
 * @internal
 */
const normalizeType = (raw?: string): MusicListFilters['type'] | undefined => {
  const trimmed = raw?.trim().toLowerCase()
  if (!trimmed) return undefined

  return MUSIC_TYPE_CODE_BY_LABEL[trimmed]
}

/**
 * Normalizes request query parameters into repository-ready filters.
 *
 * @param params - Raw query from {@link musicListFiltersParamsSchema}
 * @returns {@link MusicListFilters} with DB `type` codes when a type filter is
 * present and `provider` normalized by {@link normalizeProviders}
 *
 * @remarks
 * Used by {@link musicListService} for repository queries and
 * {@link musicListCache.key} (must stay stable for cache hits).
 *
 * @example
 * ```typescript
 * mapMusicListFilters({ page: 1, limit: 10, type: 'opening' })
 * // { page: 1, limit: 10, type: 'OP', ... }
 * ```
 *
 * @see {@link buildMusicListFilters}
 */
export const mapMusicListFilters = (
  params: MusicListFiltersParams
): MusicListFilters => {
  return {
    page: params.page,
    limit: params.limit,
    type: normalizeType(params.type),
    query: params.query?.trim() || undefined,
    year: params.year,
    yearFrom: params.yearFrom,
    yearTo: params.yearTo,
    provider: normalizeProviders(params.provider),
    sort: params.sort,
  }
}
