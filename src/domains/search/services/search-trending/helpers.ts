/**
 * Turns a counted search path into a trending entry.
 *
 * @module domains/search/services/search-trending/helpers
 */
import type { TrendingSearch } from '@search/schemas/search-trending-schema'
import { buildSearchPath, parseSearchPath } from '@search/utils/search-url'

/**
 * The trending entry for `path`, or `null` unless it is the canonical path
 * of a plain text search (a query and nothing else: no facets, sort or page).
 *
 * @example
 * ```typescript
 * toTrendingSearch('/search/manga/q-one-piece')
 * // { type: 'manga', query: 'one piece', href: '/search/manga/q-one-piece' }
 * ```
 */
export const toTrendingSearch = (path: string): TrendingSearch | null => {
  const parsed = parseSearchPath(path.split('/').slice(2))
  if (!parsed.ok) return null
  const { type, q } = parsed.state
  // The grouped `all` page has no single catalog to label its chip with.
  if (!q || type === 'all') return null
  const plainPath = buildSearchPath({
    type,
    q,
    genre: [],
    status: [],
    format: [],
    page: 1,
  })
  return plainPath === path ? { type, query: q, href: path } : null
}
