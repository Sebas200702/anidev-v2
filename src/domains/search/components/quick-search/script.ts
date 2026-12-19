/**
 * Client controller of the quick-search modal.
 *
 * @module domains/search/components/quick-search/script
 * @remarks
 * Registered once with `document`-level delegation, so it survives the
 * `ClientRouter` page swaps that replace the dialog element. Requests are
 * debounced; {@link search} aborts the previous one.
 */
import { openModal } from '@components/modal/script'
import { navigate } from 'astro:transitions/client'
import { setActiveRow, toggleAudio } from './render'
import { QUICK_SEARCH_DEBOUNCE_MS } from './constants'
import { getOptions, getParts } from './dom'
import type { QuickSearchParts } from './dom'
import { loadHistory } from './idle/history'
import { loadTrending, runTrend } from './idle/trending'
import {
  getMinQueryLength,
  type QuickSearchScope,
} from '@search/utils/search-rows'
import { search } from './request'
import { getSearchKey } from './search-key'
import {
  getFullSearchHref,
  rememberSearch,
  restoreSearch,
  selectScope,
  stopLoading,
  state,
} from './session'

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))

export const openQuickSearch = (): void => {
  const parts = getParts()
  if (!parts || parts.dialog.open) return
  restoreSearch(parts)
  openModal(parts.dialog)
  parts.input.focus()
  void search(parts)
  void loadHistory(parts)
  void loadTrending(parts)
}

/** Cleanup when the quick-search dialog closes (the Modal closes it). */
const close = (event: Event) => {
  if (!(event.target instanceof Element) || event.target.id !== 'quick-search')
    return
  window.clearTimeout(state.timer)
  state.request?.abort()
  const parts = getParts()
  if (parts) stopLoading(parts)
}

const selectTab = (parts: QuickSearchParts, tab: HTMLElement) => {
  window.clearTimeout(state.timer)
  selectScope(parts, tab.dataset.qsTab as QuickSearchScope)
  rememberSearch(parts)
  void search(parts)
  parts.input.focus()
}

const onArrow = (parts: QuickSearchParts, event: KeyboardEvent) => {
  const count = getOptions(parts).length
  if (!count || parts.results.inert) return
  event.preventDefault()
  const step = event.key === 'ArrowDown' ? 1 : -1
  state.active = (state.active + step + count) % count
  setActiveRow(parts, state.active)
}

const onEnter = (parts: QuickSearchParts, event: KeyboardEvent) => {
  event.preventDefault()
  const q = parts.input.value.trim()
  const row = parts.results.inert
    ? null
    : getOptions(parts)[state.active]?.querySelector('a')
  const href =
    !event.shiftKey && row ? row.getAttribute('href') : getFullSearchHref(q)
  if (href) void navigate(href)
}

const onKeydown = (event: KeyboardEvent) => {
  const parts = getParts()
  if (!parts) return
  const isOpenShortcut =
    (event.key === 'k' && (event.metaKey || event.ctrlKey)) ||
    (event.key === getSearchKey() &&
      !isTyping(event.target) &&
      !event.metaKey &&
      !event.ctrlKey)
  if (isOpenShortcut && !parts.dialog.open) {
    event.preventDefault()
    openQuickSearch()
    return
  }
  if (!parts.dialog.open || event.target !== parts.input) return
  if (event.key === 'Escape') {
    // A search input clears itself on Escape; close without losing the query.
    event.preventDefault()
    parts.dialog.close()
    return
  }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp')
    onArrow(parts, event)
  else if (event.key === 'Enter') onEnter(parts, event)
}

const onClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement | null
  if (!target) return
  if (target.closest('[data-quick-search-open]')) return openQuickSearch()
  const parts = getParts()
  if (!parts?.dialog.open) return
  const play = target.closest<HTMLButtonElement>('[data-qs-play]')
  if (play) return toggleAudio(play, event.shiftKey)
  const tab = target.closest<HTMLElement>('[data-qs-tab]')
  if (tab) selectTab(parts, tab)
  const trend = target.closest<HTMLElement>('[data-qs-trend]')
  if (trend) runTrend(parts, trend)
  if (target.closest('[data-qs-clear]')) {
    void fetch('/api/search-history', { method: 'DELETE' }).then(() =>
      loadHistory(parts)
    )
  }
}

const onInput = (event: Event) => {
  const parts = getParts()
  if (parts?.input !== event.target) return
  rememberSearch(parts)
  // Every keystroke cancels the pending search; it fires once typing pauses.
  window.clearTimeout(state.timer)
  if (parts.input.value.trim().length < getMinQueryLength('anime')) {
    void search(parts) // nothing to fetch: reset the view right away
    return
  }
  state.timer = window.setTimeout(
    () => void search(parts),
    QUICK_SEARCH_DEBOUNCE_MS
  )
}

let isInitialized = false

/** Wires the modal for the whole document lifetime. */
export const initQuickSearch = (): void => {
  if (isInitialized) return
  isInitialized = true
  document.addEventListener('click', onClick)
  document.addEventListener('input', onInput)
  document.addEventListener('keydown', onKeydown)
  document.addEventListener('close', close, true)
}
