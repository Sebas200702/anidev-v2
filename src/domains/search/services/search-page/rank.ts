/**
 * Catalog order of the grouped `all` page.
 *
 * @module domains/search/services/search-page/rank
 * @remarks
 * Same rule as the quick-search modal's `rankGroups`: the catalog whose top
 * hit matches the query best comes first (exact › prefix › word › contains).
 * Ties keep the catalog order, and catalogs without matches go last.
 */
import { getMatchScore } from '@shared/components/quick-search/ranking'
import { toQuickRows } from '@shared/components/quick-search/rows'
import type { CatalogSearchAllGroup } from '@search/schemas'

/** Score of a catalog's first card; `-1` when it has none. */
const topScore = (q: string, { type, list }: CatalogSearchAllGroup) => {
  if (list.length === 0) return -1
  const [row] = toQuickRows(type, list.slice(0, 1))
  return row ? getMatchScore(q, row) : 0
}

/** `groups` with the best-matching catalog first (stable sort). */
export const rankAllGroups = (
  q: string,
  groups: CatalogSearchAllGroup[]
): CatalogSearchAllGroup[] =>
  groups
    .map((group) => ({ group, score: topScore(q, group) }))
    .sort((a, b) => b.score - a.score)
    .map(({ group }) => group)
