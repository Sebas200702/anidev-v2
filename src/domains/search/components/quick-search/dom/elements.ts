/**
 * DOM lookups of the quick-search modal.
 *
 * @module domains/search/components/quick-search/dom/elements
 * @remarks
 * Rendering lives in `render-rows.ts` / `render-preview.ts`; everything is
 * built with `createElement` + `textContent`, so API text is never
 * interpreted as HTML.
 */

const query = <T extends HTMLElement>(selector: string): T | null =>
  document.querySelector<T>(`#quick-search ${selector}`)

/** Live elements of the dialog currently in the document. */
export const getParts = () => {
  const dialog = document.querySelector<HTMLDialogElement>('#quick-search')
  const input = query<HTMLInputElement>('[data-qs-input]')
  const results = query<HTMLUListElement>('[data-qs-results]')
  const body = query<HTMLElement>('[data-qs-body]')
  const empty = query<HTMLElement>('[data-qs-empty]')
  const status = query<HTMLElement>('[data-qs-status]')
  const statusTitle = query<HTMLElement>('[data-qs-status-title]')
  const statusText = query<HTMLElement>('[data-qs-status-text]')
  const statusLink = query<HTMLAnchorElement>('[data-qs-status-link]')
  const all = query<HTMLAnchorElement>('[data-qs-all]')
  const allLabel = query<HTMLElement>('[data-qs-all-label]')
  if (
    !dialog ||
    !input ||
    !results ||
    !body ||
    !empty ||
    !status ||
    !statusTitle ||
    !statusText ||
    !statusLink ||
    !all ||
    !allLabel
  )
    return null
  return {
    dialog,
    input,
    results,
    body,
    empty,
    status,
    statusTitle,
    statusText,
    statusLink,
    all,
    allLabel,
    preview: query<HTMLElement>('[data-qs-preview]'),
    trending: query<HTMLElement>('[data-qs-trending]'),
    trendingList: query<HTMLUListElement>('[data-qs-trending-list]'),
    history: query<HTMLElement>('[data-qs-history]'),
    historyList: query<HTMLUListElement>('[data-qs-history-list]'),
    loader: query<HTMLElement>('[data-qs-loader]'),
  }
}

export type QuickSearchParts = NonNullable<ReturnType<typeof getParts>>

/** `createElement` with classes and optional text. */
export const make = (tag: string, className: string, text?: string) => {
  const node = document.createElement(tag)
  node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

/** Options of the listbox, in visual order (section labels excluded). */
export const getOptions = (parts: QuickSearchParts) => [
  ...parts.results.querySelectorAll<HTMLElement>('[role="option"]'),
]

/** Writes a count into each tab badge; a missing count clears it. */
export const setTabCounts = (
  parts: QuickSearchParts,
  counts: Partial<Record<string, number>>
) => {
  for (const tab of parts.dialog.querySelectorAll<HTMLElement>(
    '[data-qs-tab]'
  )) {
    const badge = tab.querySelector('[data-qs-count]')
    const total = counts[tab.dataset.qsTab ?? '']
    if (badge) badge.textContent = total === undefined ? '' : String(total)
  }
}
