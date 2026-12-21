/**
 * Client filter for the showcase sidebar.
 *
 * @module shared/components/showcase/filter
 * @remarks
 * Progressive enhancement: the filter box ships `hidden` and is revealed here,
 * so without JavaScript the sidebar is simply the full list. Entries are
 * matched on their `data-filter-text` (title, owner and summary).
 */

/** True when every whitespace-separated term of `query` is in `text`. */
export const matchesQuery = (text: string, query: string) => {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  const haystack = text.toLowerCase()
  return terms.every((term) => haystack.includes(term))
}

interface ShowcaseFilterHandle {
  destroy: () => void
}

/**
 * Wires the sidebar filter currently in the DOM.
 *
 * @returns A disposer, or `undefined` when the page has no filter
 */
export const initShowcaseFilter = (): ShowcaseFilterHandle | undefined => {
  const root = document.querySelector<HTMLElement>('[data-showcase-filter]')
  const input = root?.querySelector('input')
  if (!root || !input) return
  root.hidden = false

  const items = [
    ...document.querySelectorAll<HTMLElement>('[data-filter-text]'),
  ]
  const status = document.querySelector<HTMLElement>('[data-filter-status]')

  const apply = () => {
    let shown = 0
    for (const item of items) {
      const match = matchesQuery(item.dataset.filterText ?? '', input.value)
      item.hidden = !match
      if (match && item.closest('[data-nav-primary]')) shown += 1
    }
    for (const group of document.querySelectorAll<HTMLElement>(
      '[data-filter-group]'
    )) {
      group.hidden = !group.querySelector('[data-filter-text]:not([hidden])')
    }
    if (status) {
      const noun = shown === 1 ? 'component' : 'components'
      status.textContent = input.value ? `${shown} ${noun} found` : ''
    }
  }

  input.addEventListener('input', apply)
  return { destroy: () => input.removeEventListener('input', apply) }
}
