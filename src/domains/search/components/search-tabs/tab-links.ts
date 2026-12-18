/**
 * Tab link rules of the search tabs.
 *
 * @module domains/search/components/search-tabs/tab-links
 */
import { SEARCH_PAGE_TYPES } from '@search/constants'
import { switchSearchCatalog } from '@search/utils/search-links'
import {
  buildSearchPath,
  type SearchType,
  type SearchUrlState,
} from '@search/utils/search-url'

/** With an image only anime can answer: every other tab is disabled. */
export const imageDisabledTabs = (): SearchType[] =>
  SEARCH_PAGE_TYPES.filter((type) => type !== 'anime')

/**
 * Href of the `type` tab, or `undefined` when it is disabled. `all` without
 * a keyword leads to the search landing.
 */
export function buildTabHref(
  state: SearchUrlState,
  type: SearchType,
  disabled: readonly SearchType[] = []
): string | undefined {
  if (disabled.includes(type)) return undefined
  return type === 'all' && !state.q
    ? '/search'
    : buildSearchPath(switchSearchCatalog(state, type))
}
