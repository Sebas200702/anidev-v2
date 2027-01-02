/**
 * Loads a search page and what its result means for the response.
 *
 * @module domains/search/services/search-page/outcome
 */
import { getSearchIndexing } from '@search/policies/search-indexing'
import { isSearchQueryTooShort } from '@search/utils/search-page-guards'
import type { SearchUrlState } from '@search/utils/search-url'
import { InfraError } from '@shared/errors/app-error'
import { loadSearchPageData, type SearchPageData } from './load-page'
import { recordSearchExecution } from './record'

/**
 * Loads the page of `state`, counts the execution and decides its indexing.
 *
 * @remarks
 * An infrastructure failure is reported (`hasInfraError`), not thrown. A query
 * below the minimum, a failed load and an image search are never counted.
 */
export const loadSearchOutcome = async (
  state: SearchUrlState | null,
  userId: string | undefined,
  size?: number
) => {
  const isImage = !!state?.img
  const isTooShort = isSearchQueryTooShort(state?.q) // below the minimum no catalog is queried
  let hasInfraError = false
  let data: SearchPageData = { vocabulary: { genres: [], demographics: [] } }
  try {
    data = await loadSearchPageData(state, { userId, isTooShort, size })
  } catch (error) {
    if (!(error instanceof InfraError)) throw error
    hasInfraError = true
  }
  const { all, catalog } = data
  const result = catalog?.ok ? catalog.result : undefined
  const total =
    result?.total ?? all?.groups.reduce((sum, { total }) => sum + total, 0) ?? 0
  const runs =
    !data.notFound && state && !hasInfraError && !isTooShort && !isImage
      ? await recordSearchExecution({ state, total, userId })
      : 0
  let indexing = { shouldIndex: !state }
  if (state && !hasInfraError && !isTooShort && !isImage) {
    indexing = getSearchIndexing({ state, total, runs })
  }
  return { data, result, total, isImage, isTooShort, hasInfraError, indexing }
}
