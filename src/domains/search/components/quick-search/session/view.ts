/**
 * Puts the kept query and tab back into a freshly swapped modal.
 *
 * @module domains/search/components/quick-search/session/view
 * @see {@link readSearchSession}
 */
import type { QuickSearchParts } from '@search/components/quick-search/dom'
import { readSearchSession, saveSearchSession } from './storage'
import { state } from './state'
import type { QuickSearchScope } from '@search/utils/search-rows'

/** Marks `scope`'s tab as selected and makes it the active catalog. */
export const selectScope = (
  parts: QuickSearchParts,
  scope: QuickSearchScope
) => {
  state.scope = scope
  for (const node of parts.dialog.querySelectorAll<HTMLElement>(
    '[data-qs-tab]'
  )) {
    node.setAttribute('aria-selected', String(node.dataset.qsTab === scope))
  }
}

/** Stores the current input and tab for the next page. */
export const rememberSearch = (parts: QuickSearchParts) =>
  saveSearchSession(window.sessionStorage, {
    q: parts.input.value,
    scope: state.scope,
  })

/** Refills the input and tab from the last page, cursor at the end. */
export const restoreSearch = (parts: QuickSearchParts) => {
  const { q, scope } = readSearchSession(window.sessionStorage)
  selectScope(parts, scope)
  if (!q || parts.input.value) return
  parts.input.value = q
  parts.input.setSelectionRange(q.length, q.length)
}
