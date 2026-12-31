/**
 * Mutable state of the quick-search modal and its view switches.
 *
 * @module domains/search/components/quick-search/session/state
 */
import { qsText } from '@search/components/quick-search/text'
import { pageLocale } from '@shared/i18n/client'
import { plural } from '@shared/i18n/messages'
import {
  finishLoadingBar,
  startLoadingBar,
} from '@components/loading-bar/control'
import type { QuickSearchParts } from '@search/components/quick-search/dom'
import {
  buildFullSearchHref,
  type QuickSearchScope,
} from '@search/utils/search-rows'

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

/** Freezes (or thaws) the list and the notice for assistive tech and input. */
const applyBusyState = (parts: QuickSearchParts, state: 'busy' | 'idle') => {
  const isBusy = state === 'busy'
  for (const element of [parts.results, parts.status]) {
    element.setAttribute('aria-busy', String(isBusy))
    element.inert = isBusy
  }
}

/** Loading bar + frozen list while a request is pending. */
export const startLoading = (parts: QuickSearchParts) => {
  applyBusyState(parts, 'busy')
  if (parts.loader) startLoadingBar(parts.loader)
}

/** Completes the loading bar and unfreezes the list. */
export const stopLoading = (parts: QuickSearchParts) => {
  applyBusyState(parts, 'idle')
  if (parts.loader) finishLoadingBar(parts.loader)
}

export const showView = (
  parts: QuickSearchParts,
  view: 'empty' | 'results'
) => {
  parts.empty.hidden = view !== 'empty'
  parts.body.hidden = view !== 'results'
  parts.input.setAttribute('aria-expanded', String(view === 'results'))
}

const getFooterLabel = (q: string, total?: number) => {
  const t = qsText()
  if (!q) return t.advanced
  if (total) return plural(pageLocale(), t.seeAllCount, total)
  return t.seeAll
}

export const updateFooter = (
  parts: QuickSearchParts,
  q: string,
  total?: number
) => {
  parts.all.setAttribute('href', getFullSearchHref(q))
  parts.allLabel.textContent = getFooterLabel(q, total)
}
