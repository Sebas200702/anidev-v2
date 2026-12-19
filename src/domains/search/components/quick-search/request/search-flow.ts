/**
 * One search round of the quick-search modal: request, render, notices.
 *
 * @module domains/search/components/quick-search/request/search-flow
 * @remarks
 * The previous request is aborted first, so a slow answer can never
 * overwrite a newer one. What is on screen stays until the answer lands.
 */
import {
  QUICK_SEARCH_ALL_LIMIT,
  QUICK_SEARCH_LIMIT,
} from '@search/components/quick-search/constants'
import { setTabCounts } from '@search/components/quick-search/dom'
import type { QuickSearchParts } from '@search/components/quick-search/dom'
import { renderPreview } from '@search/components/quick-search/preview'
import { renderGroups } from '@search/components/quick-search/render'
import { fetchAllGroups, fetchCatalog } from './requests'
import { getMinQueryLength } from '@search/utils/search-rows'
import {
  getFullSearchHref,
  startLoading,
  stopLoading,
  showStatus,
  showView,
  state,
  updateFooter,
} from '@search/components/quick-search/session'
import type { QuickSearchGroup } from '@search/utils/search-rows'

const loadGroups = async (q: string, signal: AbortSignal) => {
  if (state.scope === 'all')
    return fetchAllGroups(q, QUICK_SEARCH_ALL_LIMIT, signal)
  const page = await fetchCatalog(state.scope, q, QUICK_SEARCH_LIMIT, signal)
  const groups: QuickSearchGroup[] = page.rows.length
    ? [{ type: state.scope, label: '', ...page }]
    : []
  return { groups, totals: { [state.scope]: page.total } }
}

export const search = async (parts: QuickSearchParts) => {
  const q = parts.input.value.trim()
  state.request?.abort()
  state.active = -1
  updateFooter(parts, q)
  if (q.length < getMinQueryLength('anime')) {
    stopLoading(parts)
    renderGroups(parts, [])
    setTabCounts(parts, {})
    showStatus(parts, '')
    showView(parts, 'empty')
    return
  }
  const controller = new AbortController()
  state.request = controller
  startLoading(parts)
  try {
    const { groups, totals } = await loadGroups(q, controller.signal)
    renderGroups(parts, groups)
    renderPreview(parts, groups[0]?.rows[0])
    setTabCounts(parts, totals)
    showView(parts, 'results')
    showStatus(
      parts,
      groups.length ? '' : `No matches for “${q}”`,
      groups.length
        ? ''
        : 'Check the spelling, try fewer words, or switch catalog above.',
      getFullSearchHref(q)
    )
    updateFooter(
      parts,
      q,
      state.scope === 'all' ? undefined : totals[state.scope]
    )
  } catch (error) {
    if ((error as Error).name === 'AbortError') return
    renderGroups(parts, [])
    showView(parts, 'results')
    showStatus(
      parts,
      'Search is unavailable',
      'Something went wrong. Try again in a moment.'
    )
  } finally {
    if (state.request === controller && !controller.signal.aborted) {
      stopLoading(parts)
    }
  }
}
