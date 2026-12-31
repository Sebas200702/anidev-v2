/**
 * Recent searches of the quick-search empty state.
 *
 * @module domains/search/components/quick-search/idle/history
 * @remarks
 * Signed-in visitors only: guarded by the client shell / session hint cookie
 * so anonymous visitors never fire a guaranteed-401 request on `Ctrl+K`, and
 * memoized in memory for 60 s between opens.
 */
import { qsText } from '@search/components/quick-search/text'
import { labelOf } from '@shared/i18n/messages'
import {
  QUICK_SEARCH_HISTORY_LIMIT,
  QUICK_SEARCH_LABELS,
} from '@search/components/quick-search/constants'
import {
  make,
  type QuickSearchParts,
} from '@search/components/quick-search/dom'
import { HISTORY_CLOCK_PATH } from '@search/components/quick-search/render'
import {
  hasSessionHintCookie,
  readCachedShell,
} from '@utils/client-session/storage'
import {
  buildFullSearchHref,
  type QuickSearchType,
} from '@search/utils/search-rows'

interface HistoryEntry {
  label: string
  scope: string
  href: string
}

const HISTORY_CACHE_TTL_MS = 60_000

let cachedHistory: { entries: HistoryEntry[]; expiresAt: number } | null = null

/** Clears the in-memory search history cache so the next open refetches. */
export const invalidateHistoryCache = (): void => {
  cachedHistory = null
}

const renderEntry = ({ label, scope, href }: HistoryEntry) => {
  const item = make('li', '')
  const link = make(
    'a',
    'hover:bg-surface-overlay focus-visible:outline-focus flex min-h-11 items-center gap-3 rounded-editorial px-2 focus-visible:outline-2'
  )
  link.setAttribute('href', href)
  link.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" class="text-on-surface-subtle size-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter"><path d="${HISTORY_CLOCK_PATH}"/></svg>`
  link.append(
    make('span', 'text-on-surface min-w-0 flex-1 truncate text-15', label),
    make('span', 'plate-label text-10', scope)
  )
  item.append(link)
  return item
}

const renderHistory = (
  history: HTMLElement,
  historyList: HTMLUListElement,
  entries: HistoryEntry[]
) => {
  historyList.replaceChildren(...entries.map(renderEntry))
  history.hidden = entries.length === 0
}

export const loadHistory = async (
  parts: QuickSearchParts,
  options?: { force?: boolean }
) => {
  const { history, historyList } = parts
  if (!history || !historyList) return
  if (!readCachedShell()?.user && !hasSessionHintCookie()) {
    historyList.replaceChildren()
    history.hidden = true
    return
  }
  if (
    !options?.force &&
    cachedHistory &&
    Date.now() < cachedHistory.expiresAt
  ) {
    renderHistory(history, historyList, cachedHistory.entries)
    return
  }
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
              scope: labelOf(
                qsText(),
                QUICK_SEARCH_LABELS[scope as QuickSearchType] ?? scope
              ),
              href: buildFullSearchHref(query, scope as QuickSearchType),
            },
          ]
        : []
    )
    cachedHistory = { entries, expiresAt: Date.now() + HISTORY_CACHE_TTL_MS }
    renderHistory(history, historyList, entries)
  } catch {
    // history is a nicety; the empty state still works without it
  }
}
