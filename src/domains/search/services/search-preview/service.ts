/**
 * Quick-search preview extras of one catalog record.
 *
 * @module domains/search/services/search-preview/service
 */
import { cacheGet, cacheSet, withStaleCache } from '@lib/cache'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import {
  type SearchPreviewType,
  searchPreviewRepository as repository,
} from '@search/repositories/search-preview'
import {
  type SearchPreview,
  type SearchPreviewQuery,
  searchPreviewSchema,
} from '@search/schemas/search-preview-schema'
import { type ErrorCode, ErrorCodes } from '@shared/errors/codes'
import { DomainError } from '@shared/errors/domain-error'
import { mapSearchPreview } from './mapper'

/** 404 code of a missing record, per catalog. */
const NOT_FOUND: Record<SearchPreviewType, ErrorCode> = {
  anime: ErrorCodes.ANIME_NOT_FOUND,
  manga: ErrorCodes.MANGA_NOT_FOUND,
  music: ErrorCodes.MUSIC_NOT_FOUND,
  characters: ErrorCodes.CHARACTER_NOT_FOUND,
  artists: ErrorCodes.MUSIC_NOT_FOUND,
  staff: ErrorCodes.PERSON_NOT_FOUND,
  studios: ErrorCodes.PRODUCER_NOT_FOUND,
  magazines: ErrorCodes.PRODUCER_NOT_FOUND,
}

const cacheKey = ({ type, id }: SearchPreviewQuery) =>
  `${CacheKeyPrefix.SearchPreview}:${type}:${id}`

/**
 * Builds the side-panel extras of the quick-search modal.
 *
 * @remarks
 * Cached for a day with a stale fallback (catalog data only changes with
 * ingestion); misses are not cached.
 */
export const searchPreviewService = {
  /**
   * Preview extras of one record.
   *
   * @param query - Catalog `type` and record `id`
   * @returns `{ value, isStale }`
   * @throws {DomainError} `*_NOT_FOUND` when the record is missing or adult
   * @throws {InfraError} On database failure with no cached copy
   */
  async getPreview(
    query: SearchPreviewQuery
  ): Promise<StaleResult<SearchPreview>> {
    const key = cacheKey(query)
    const { value, isStale } = await withStaleCache<SearchPreview | null>({
      key,
      staleKey: `${key}:stale`,
      getCache: () => cacheGet<SearchPreview>(key),
      getStaleCache: (staleKey) => cacheGet<SearchPreview>(staleKey),
      setCache: (_, preview) =>
        cacheSet(key, preview, { ttlSeconds: CacheTtl.Long }),
      setStaleCache: (staleKey, preview) =>
        cacheSet(staleKey, preview, { ttlSeconds: CacheTtl.Stale }),
      shouldCache: (preview) => preview !== null,
      schema: searchPreviewSchema,
      compute: async () => {
        const row = await repository.getPreviewRow(query.type, query.id)
        return row ? mapSearchPreview(query.type, query.id, row) : null
      },
    })
    if (!value) {
      throw new DomainError(NOT_FOUND[query.type], 'Preview not found', query)
    }
    return { value, isStale }
  },
}
