/**
 * Pure helpers of the home trending dossier.
 *
 * @module domains/search/components/home-dossier/helpers
 */
import type { TrendingKind } from '@search/mappers/home-trending'
import { buildSearchPath } from '@search/utils/search-url'
import { DOSSIER_TOP_SEARCH } from './constants'

/**
 * Search listing a catalog's top entries, for the "Top …" action.
 *
 * @example
 * ```typescript
 * getDossierTopHref('anime') // '/search/anime/sort-popularity'
 * ```
 */
export const getDossierTopHref = (kind: TrendingKind): string => {
  const { type, sort } = DOSSIER_TOP_SEARCH[kind]
  return buildSearchPath({
    type,
    sort,
    genre: [],
    status: [],
    format: [],
    page: 1,
  })
}
