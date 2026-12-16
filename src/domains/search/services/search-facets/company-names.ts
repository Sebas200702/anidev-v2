/**
 * Studio and magazine names for the ids a search filters on.
 *
 * @module domains/search/services/search-facets/company-names
 */
import { searchFacetsRepository } from '@search/repositories/search-facets'
import type { SearchUrlState } from '@search/utils/search-url'
import { logger } from '@utils/logger-util'
import type { ResolvedFacets } from './service'

/**
 * Labels the studio and magazine ids of `state` with their names. Best
 * effort: the ids still filter correctly, so a failed lookup only leaves
 * `Studio #id` labels.
 */
export const resolveCompanyNames = async (
  state: SearchUrlState,
  filters: ResolvedFacets
): Promise<void> => {
  const requested = [
    ['producer', state.producer, 'studio', 'Studio'],
    ['magazine', state.magazine, 'magazine', 'Magazine'],
  ] as const
  // The two lookups are independent reads, so they run together.
  const labelled = await Promise.all(
    requested.map(async ([key, ids, kind, noun]) => {
      if (!ids?.length) return undefined
      let names = new Map<number, string>()
      try {
        names = await searchFacetsRepository.listProducerNames(ids, kind)
      } catch (error) {
        logger.warn({ error, ids }, '[SEARCH_FACETS] company names unavailable')
      }
      return [key, ids.map((id) => names.get(id) ?? `${noun} #${id}`)] as const
    })
  )
  for (const entry of labelled) {
    if (entry) filters[entry[0]] = entry[1]
  }
}
