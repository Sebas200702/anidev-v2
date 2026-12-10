/**
 * Recent searches of the quick-search empty state.
 *
 * @module shared/components/quick-search/idle/history
 * @remarks
 * Signed-in visitors only: an anonymous `GET /api/search-history` answers
 * non-OK and only the illustration shows.
 */
import { QUICK_SEARCH_HISTORY_LIMIT, QUICK_SEARCH_LABELS } from '../constants'
import { make } from '../dom'
import { HISTORY_CLOCK_PATH } from '../render'
import type { QuickSearchParts } from '../dom'
import { buildFullSearchHref } from '@utils/search-rows'
import type { QuickSearchType } from '@utils/search-rows'

interface HistoryEntry {
  label: string
  scope: string
  href: string
}

const renderEntry = ({ label, scope, href }: HistoryEntry) => {
  const item = make('li', '')
  const link = make(
    'a',
    'hover:bg-surface-overlay focus-visible:outline-focus flex min-h-11 items-center gap-3 rounded-editorial px-2 focus-visible:outline-2'
  )
  link.setAttribute('href', href)
  link.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" class="text-on-surface-subtle size-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${HISTORY_CLOCK_PATH}"/></svg>`
  link.append(
    make('span', 'text-on-surface min-w-0 flex-1 truncate text-[15px]', label),
    make('span', 'plate-label text-[10px]', scope)
  )
  item.append(link)
  return item
}

export const loadHistory = async (parts: QuickSearchParts) => {
  const { history, historyList } = parts
  if (!history || !historyList) return
  try {
    const response = await fetch(
      `/api/search-history?limit=${QUICK_SEARCH_HISTORY_LIMIT}`
    )
    if (!response.ok) return
    const { data } = (await response.json()) as {
      data: { scope: string; query: string | null }[]
    }
    const entries = data.flatMap(({ scope, query }) =>
      query
        ? [
            {
              label: query,
              scope: QUICK_SEARCH_LABELS[scope as QuickSearchType] ?? scope,
              href: buildFullSearchHref(query, scope as QuickSearchType),
            },
          ]
        : []
    )
    historyList.replaceChildren(...entries.map(renderEntry))
    history.hidden = entries.length === 0
  } catch {
    // history is a nicety; the empty state still works without it
  }
}
