/**
 * Mutable state of the quick-search modal and its view switches.
 *
 * @module shared/components/quick-search/session/state
 */
import { setLoadingBar } from '@components/loading-bar/control'
import type { QuickSearchParts } from '../dom'
import { buildFullSearchHref } from '../rows'
import type { QuickSearchScope } from '../types'

export const state = {
  scope: 'all' as QuickSearchScope,
  active: -1,
  timer: 0,
  request: null as AbortController | null,
}

/**
 * Full search page for the current query and tab: the All tab opens every
 * catalog, a catalog tab opens that catalog.
 */
export const getFullSearchHref = (q: string) => {
  if (q) return buildFullSearchHref(q, state.scope)
  return state.scope === 'all' ? '/search' : `/search/${state.scope}`
}

/** Shows the no-results / error notice, or hides it when `title` is empty. */
export const showStatus = (
  parts: QuickSearchParts,
  title: string,
  text = '',
  href = '/search/anime'
) => {
  parts.statusTitle.textContent = title
  parts.statusText.textContent = text
  parts.statusLink.setAttribute('href', href)
  parts.status.hidden = !title
  if (title) parts.body.hidden = true
}

/** Loading bar + frozen list while a request is pending. */
export const setLoading = (parts: QuickSearchParts, loading: boolean) => {
  const { loader, results } = parts
  results.setAttribute('aria-busy', String(loading))
  results.inert = loading
  parts.status.setAttribute('aria-busy', String(loading))
  parts.status.inert = loading
  if (loader) setLoadingBar(loader, loading)
}

export const showView = (
  parts: QuickSearchParts,
  view: 'empty' | 'results'
) => {
  parts.empty.hidden = view !== 'empty'
  parts.body.hidden = view !== 'results'
  parts.input.setAttribute('aria-expanded', String(view === 'results'))
}

export const updateFooter = (
  parts: QuickSearchParts,
  q: string,
  total?: number
) => {
  parts.all.setAttribute('href', getFullSearchHref(q))
  parts.allLabel.textContent = !q
    ? 'Advanced search'
    : total
      ? `See all ${total} results`
      : 'See all results'
}
