/**
 * Result cache for the image search cascade, keyed by a SHA-256 of the
 * normalized bytes (or URL). Cache failures never break a search.
 *
 * @module domains/search/services/image-search/result-cache
 */

import { createHash } from 'node:crypto'
import { cacheGet, cacheSet } from '@lib/cache/cache-primitives'
import type { CacheTtl } from '@lib/cache/config'
import { CACHE_VERSIONS } from '@lib/cache/versions'
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import type { ImageInput, ImageSearchMode } from './types'

/** Cache TTL for results with matches: 24 hours. */
export const IMAGE_SEARCH_CACHE_TTL = 86_400 as CacheTtl

/** Cache TTL for no-match results (may be transient): 10 minutes. */
export const IMAGE_SEARCH_NEGATIVE_CACHE_TTL = 600 as CacheTtl

/** Injectable cache primitives (for tests). */
export type ImageSearchCacheDeps = {
  cacheGet?: <T>(key: string) => Promise<T | null>
  cacheSet?: <T>(
    key: string,
    value: T,
    options: { ttlSeconds: CacheTtl }
  ) => Promise<void>
}

/** Builds `image-search:v2:<mode>:<sha256 hex>`; `null` for empty input. */
export function buildImageSearchCacheKey(
  mode: ImageSearchMode,
  input: ImageInput
): string | null {
  const hash = createHash('sha256')
  if (input.bytes && input.bytes.byteLength > 0) hash.update(input.bytes)
  else if (input.url) hash.update(input.url)
  else return null
  return `image-search:v${CACHE_VERSIONS.imageSearchResult}:${mode}:${hash.digest('hex')}`
}

/** Reads a cached result; any failure resolves to `null`. */
export async function readCachedResult(
  key: string | null,
  deps?: ImageSearchCacheDeps
): Promise<ImageSearchResult | null> {
  if (!key) return null
  try {
    return await (deps?.cacheGet ?? cacheGet)<ImageSearchResult>(key)
  } catch {
    return null
  }
}

/**
 * Writes a result (24 h with matches, 10 min without); any failure is
 * swallowed. Callers must only write results of clean, in-budget searches.
 */
export async function writeCachedResult(
  key: string | null,
  result: ImageSearchResult,
  deps?: ImageSearchCacheDeps
): Promise<void> {
  if (!key) return
  try {
    await (deps?.cacheSet ?? cacheSet)(key, result, {
      ttlSeconds:
        result.results.length === 0
          ? IMAGE_SEARCH_NEGATIVE_CACHE_TTL
          : IMAGE_SEARCH_CACHE_TTL,
    })
  } catch {
    // Cache is best-effort.
  }
}
