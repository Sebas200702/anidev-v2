/**
 * Stored results behind the `/search/image/<id>` page (S26). Every answer is
 * stored (24 h with matches, 10 min without), also hash and uncached cascade
 * answers, so the page renders it without re-running the cascade. Failures
 * never break a search.
 *
 * @module domains/search/services/image-search/cached-result
 */

import { cacheGet, cacheSet } from '@lib/cache/cache-primitives'
import { CACHE_VERSIONS } from '@lib/cache/versions'
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import {
  IMAGE_SEARCH_CACHE_TTL,
  IMAGE_SEARCH_NEGATIVE_CACHE_TTL,
  type ImageSearchCacheDeps,
} from './result-cache'
import { buildResultId, parseResultId } from './result-id'
import type { ImageInput, ImageSearchMode } from './types'

const pageKey = (mode: ImageSearchMode, hash: string) =>
  `image-search:page:v${CACHE_VERSIONS.imageSearchPage}:${mode}:${hash}`

/** Stores `result` for the page and returns its id (`null` for empty input). */
export async function storeResultForPage(
  mode: ImageSearchMode,
  input: ImageInput,
  result: ImageSearchResult,
  deps?: ImageSearchCacheDeps
): Promise<string | null> {
  const id = buildResultId(mode, input)
  const parsed = id ? parseResultId(id) : null
  if (!(id && parsed)) return null
  try {
    await (deps?.cacheSet ?? cacheSet)(pageKey(mode, parsed.hash), result, {
      ttlSeconds:
        result.results.length === 0
          ? IMAGE_SEARCH_NEGATIVE_CACHE_TTL
          : IMAGE_SEARCH_CACHE_TTL,
    })
  } catch {
    // Best-effort: the page shows its expired state.
  }
  return id
}

/** Reads the stored result of an id; `null` for a bad id, a miss or a failure. */
export async function readResultById(
  id: string,
  deps?: ImageSearchCacheDeps
): Promise<ImageSearchResult | null> {
  const parsed = parseResultId(id)
  if (!parsed) return null
  try {
    return await (deps?.cacheGet ?? cacheGet)<ImageSearchResult>(
      pageKey(parsed.mode, parsed.hash)
    )
  } catch {
    return null
  }
}
