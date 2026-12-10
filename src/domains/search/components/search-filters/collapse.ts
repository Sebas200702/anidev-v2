/**
 * Remembers which filter groups the visitor folded, across pages.
 *
 * @module domains/search/components/search-filters/collapse
 * @remarks
 * Groups are native `<details data-filter-group="…">`. Their names go to
 * `localStorage` on `toggle`; every page load (View Transitions included)
 * folds them again. Without storage (private mode) groups simply start
 * open. One capture listener, because `toggle` does not bubble.
 */
import { SEARCH_FILTERS_COLLAPSED_KEY } from '@search/constants'
import { parseCollapsed, withGroupState } from './collapse-state'
import { FILTER_GROUP_SELECTOR } from './constants'

const read = (): string[] => {
  try {
    return parseCollapsed(localStorage.getItem(SEARCH_FILTERS_COLLAPSED_KEY))
  } catch {
    return []
  }
}

const write = (names: string[]) => {
  try {
    localStorage.setItem(SEARCH_FILTERS_COLLAPSED_KEY, JSON.stringify(names))
  } catch {
    // Storage full or blocked: folding still works for this page.
  }
}

/** Folds the remembered groups of the current page. */
const applyCollapsed = () => {
  const folded = new Set(read())
  for (const group of document.querySelectorAll<HTMLDetailsElement>(
    FILTER_GROUP_SELECTOR
  )) {
    if (folded.has(group.dataset.filterGroup ?? '')) group.open = false
  }
}

const onToggle = (event: Event) => {
  const target = event.target
  if (
    !(target instanceof HTMLDetailsElement) ||
    !target.matches(FILTER_GROUP_SELECTOR)
  )
    return
  write(withGroupState(read(), target.dataset.filterGroup ?? '', target.open))
}

let isListening = false

/** Wires the folding memory once; safe to call on every page load. */
export const initFilterCollapse = (): void => {
  applyCollapsed()
  if (isListening) return
  isListening = true
  document.addEventListener('toggle', onToggle, true)
  document.addEventListener('astro:after-swap', applyCollapsed)
}
