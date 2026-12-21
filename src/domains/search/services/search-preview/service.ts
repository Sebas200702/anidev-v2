/**
 * Quick-search preview extras of one catalog record.
 *
 * @module domains/search/services/search-preview/service
 */
import { cacheGet, cacheSet } from '@lib/cache'
import type { StaleResult } from '@lib/cache/cache-store-types'
import { CacheTtl } from '@lib/cache/config'
import { searchPreviewCache } from '@search/cache/search-preview'
import { SEARCH_PREVIEW_NOT_FOUND_CODES } from '@search/constants'
import { searchPreviewRepository as repository } from '@search/repositories/search-preview'
import {
  type SearchPreview,
  type SearchPreviewQuery,
  searchPreviewSchema,
} from '@search/schemas/search-preview-schema'
import { DomainError } from '@shared/errors/domain-error'
import { mapSearchPreview } from '@search/mappers/search-preview'

const cacheKey = ({ type, id }: SearchPreviewQuery) =>
  searchPreviewCache.key({ type, id })

/** Negative-cache marker of a record that does not exist (or is adult). */
const missKey = (query: SearchPreviewQuery) => `${cacheKey(query)}:miss`

/**
 * Builds the side-panel extras of the quick-search modal.
 *
 * @remarks
 * Cached for a day with a stale fallback (catalog data only changes with
 * ingestion). A missing record is negative-cached for
 * {@link CacheTtl.VeryShort} under a separate `:miss` marker, so repeated
 * lookups of an unknown or adult id (scanners, stale links) skip the database.
 * The marker is only read on a cache miss, so hits pay nothing extra.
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
    const { value, isStale } = await searchPreviewCache
      .with({
        shouldCache: (preview) => preview !== null,
        schema: searchPreviewSchema,
      })
      .wrapStale(query, async () => {
        if (await cacheGet<boolean>(missKey(query))) return null
        const row = await repository.getPreviewRow(query.type, query.id)
        if (!row) {
          await cacheSet(missKey(query), true, {
            ttlSeconds: CacheTtl.VeryShort,
          })
          return null
        }
        return mapSearchPreview(query.type, query.id, row)
      })
    if (!value) {
      throw new DomainError(
        SEARCH_PREVIEW_NOT_FOUND_CODES[query.type],
        'Preview not found',
        query
      )
    }
    return { value, isStale }
  },
}
