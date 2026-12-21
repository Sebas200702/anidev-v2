/**
 * Canonical path of raw search-URL segments.
 *
 * @module domains/search/utils/search-url/build
 */
import { buildSearchPath } from './build-path'
import { parseSearchPath } from './parse'

export { buildSearchPath, imageSearchHref } from './build-path'

/**
 * Canonical path for raw URL segments, or `null` when they are invalid.
 * The route compares it with the requested path and redirects on a mismatch.
 */
export const canonicalSearchPath = (
  segments: readonly string[]
): string | null => {
  const result = parseSearchPath(segments)
  return result.ok ? buildSearchPath(result.state) : null
}
