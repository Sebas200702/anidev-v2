/**
 * Client controller of the quick-search modal.
 *
 * @module shared/components/quick-search/script
 * @remarks
 * Registered once with `document`-level delegation, so it survives the
 * `ClientRouter` page swaps that replace the dialog element. Requests are
 * debounced and the previous one is aborted, so a slow answer can never
 * overwrite a newer one.
 */
import { navigate } from 'astro:transitions/client'
import {
  QUICK_SEARCH_DEBOUNCE_MS,
  QUICK_SEARCH_HISTORY_LIMIT,
  QUICK_SEARCH_LIMIT,
} from './constants'
import { getParts, renderHistory, renderRows, setActiveRow } from './dom'
import type { QuickSearchParts } from './dom'
import { buildFullSearchHref, getMinQueryLength, toQuickRows } from './rows'
import type { QuickSearchType } from './types'

const state = {
  type: 'anime' as QuickSearchType,
  active: -1,
  rows: 0,
  timer: 0,
  request: null as AbortController | null,
}

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))

const showStatus = (parts: QuickSearchParts, message: string) => {
  parts.status.textContent = message
  parts.status.hidden = !message
}

const showView = (parts: QuickSearchParts, view: 'empty' | 'results') => {
  parts.empty.hidden = view !== 'empty'
  parts.results.hidden = view !== 'results'
  parts.input.setAttribute('aria-expanded', String(view === 'results'))
}

const updateFooter = (parts: QuickSearchParts, q: string, total?: number) => {
  parts.all.setAttribute(
    'href',
    q ? buildFullSearchHref(q, state.type) : '/search/anime'
  )
  parts.all.textContent = !q
    ? 'Advanced search →'
    : total !== undefined
      ? `See all ${total} results & filters →`
      : 'See all results & filters →'
}

const search = async (parts: QuickSearchParts) => {
  const q = parts.input.value.trim()
  state.request?.abort()
  state.active = -1
  state.rows = 0
  updateFooter(parts, q)
  if (q.length < getMinQueryLength(state.type)) {
    renderRows(parts.results, [])
    showStatus(parts, q ? 'Keep typing…' : '')
    showView(parts, q ? 'results' : 'empty')
    return
  }
  const controller = new AbortController()
  state.request = controller
  showView(parts, 'results')
  parts.results.setAttribute('aria-busy', 'true')
  try {
    const params = new URLSearchParams({
      q,
      type: state.type,
      limit: String(QUICK_SEARCH_LIMIT),
    })
    const response = await fetch(`/api/search?${params}`, {
      signal: controller.signal,
    })
    if (!response.ok) throw new Error(String(response.status))
    const body = (await response.json()) as {
      data: unknown[]
      meta?: { total?: number }
    }
    const rows = toQuickRows(state.type, body.data ?? [])
    renderRows(parts.results, rows)
    state.rows = rows.length
    showStatus(parts, rows.length ? '' : `No matches for “${q}”.`)
    updateFooter(parts, q, body.meta?.total)
  } catch (error) {
    if ((error as Error).name === 'AbortError') return
    renderRows(parts.results, [])
    showStatus(parts, 'Search is unavailable right now. Try again in a moment.')
  } finally {
    if (state.request === controller) parts.results.removeAttribute('aria-busy')
  }
}

const loadHistory = async (parts: QuickSearchParts) => {
  if (!parts.history || !parts.historyList) return
  parts.history.hidden = true
  try {
    const response = await fetch(
      `/api/search-history?limit=${QUICK_SEARCH_HISTORY_LIMIT}`
    )
    if (!response.ok) return // anonymous visitors: genres only
    const { data } = (await response.json()) as {
      data: { scope: string; query: string | null }[]
    }
    const entries = data
      .filter((entry) => entry.query)
      .map((entry) => ({
        label: entry.query as string,
        href: buildFullSearchHref(
          entry.query as string,
          entry.scope as QuickSearchType
        ),
      }))
    renderHistory(parts.historyList, entries)
    parts.history.hidden = entries.length === 0
  } catch {
    // history is a nicety; the empty state still works without it
  }
}

const open = (): void => {
  const parts = getParts()
  if (!parts || parts.dialog.open) return
  parts.dialog.showModal()
  document.documentElement.classList.add('overflow-hidden')
  parts.input.focus()
  void search(parts)
  void loadHistory(parts)
}

const close = () => {
  state.request?.abort()
  document.documentElement.classList.remove('overflow-hidden')
}

const selectTab = (parts: QuickSearchParts, tab: HTMLElement) => {
  state.type = tab.dataset.qsTab as QuickSearchType
  for (const node of parts.dialog.querySelectorAll('[data-qs-tab]')) {
    node.setAttribute('aria-selected', String(node === tab))
  }
  void search(parts)
  parts.input.focus()
}

const onKeydown = (event: KeyboardEvent) => {
  const parts = getParts()
  if (!parts) return
  const isOpenShortcut =
    (event.key === 'k' && (event.metaKey || event.ctrlKey)) ||
    (event.key === '/' &&
      !isTyping(event.target) &&
      !event.metaKey &&
      !event.ctrlKey)
  if (isOpenShortcut && !parts.dialog.open) {
    event.preventDefault()
    open()
    return
  }
  if (!parts.dialog.open || event.target !== parts.input) return

  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    if (!state.rows) return
    event.preventDefault()
    const step = event.key === 'ArrowDown' ? 1 : -1
    state.active = (state.active + step + state.rows) % state.rows
    setActiveRow(parts, state.active)
  } else if (event.key === 'Enter') {
    event.preventDefault()
    const q = parts.input.value.trim()
    const row = parts.results.children[state.active]?.querySelector('a')
    const href =
      !event.shiftKey && row
        ? row.getAttribute('href')
        : q
          ? buildFullSearchHref(q, state.type)
          : '/search/anime'
    if (href) void navigate(href)
  }
}

/** Wires the modal for the whole document lifetime. */
export const initQuickSearch = (): void => {
  document.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null
    if (!target) return
    if (target.closest('[data-quick-search-open]')) return open()
    const parts = getParts()
    if (!parts?.dialog.open) return
    if (target === parts.dialog || target.closest('[data-qs-close]'))
      parts.dialog.close()
    const tab = target.closest<HTMLElement>('[data-qs-tab]')
    if (tab) selectTab(parts, tab)
    if (target.closest('[data-qs-clear]')) {
      void fetch('/api/search-history', { method: 'DELETE' }).then(() =>
        loadHistory(parts)
      )
    }
  })
  document.addEventListener('input', (event) => {
    const parts = getParts()
    if (!parts || event.target !== parts.input) return
    window.clearTimeout(state.timer)
    state.timer = window.setTimeout(
      () => void search(parts),
      QUICK_SEARCH_DEBOUNCE_MS
    )
  })
  document.addEventListener('keydown', onKeydown)
  document.addEventListener('close', close, true)
}
