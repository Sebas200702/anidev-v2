/**
 * Client filter for the showcase catalog.
 *
 * @module shared/components/showcase/filter
 * @remarks
 * Progressive enhancement: the filter box ships `hidden` and is revealed here,
 * so without JavaScript the catalog is simply the drawn cards and the owner
 * links. Entries are
 * matched on their `data-filter-text` (title, owner and summary).
 */
import { clientText } from '@shared/i18n/translate/client'

/** True when every whitespace-separated term of `query` is in `text`. */
export const matchesQuery = (text: string, query: string) => {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  const haystack = text.toLowerCase()
  return terms.every((term) => haystack.includes(term))
}

/**
 * Whether a catalog card shows for the searched text.
 *
 * @param extra - A card outside the drawn set, shown only once searched
 */
export const isCardShown = (text: string, query: string, extra: boolean) =>
  query.trim() ? matchesQuery(text, query) : !extra

const describeFound = (found: number) =>
  found === 1
    ? clientText('1 component found')
    : clientText('{count} components found', { count: found })

interface ShowcaseFilterHandle {
  destroy: () => void
}

/**
 * Wires the catalog filter currently in the DOM.
 *
 * @returns A disposer, or `undefined` when the page has no filter
 */
export const initShowcaseFilter = (): ShowcaseFilterHandle | undefined => {
  const root = document.querySelector<HTMLElement>('[data-showcase-filter]')
  const input = root?.querySelector('input')
  if (!root || !input) return
  root.hidden = false

  const cards = [
    ...document.querySelectorAll<HTMLElement>('[data-filter-text]'),
  ]
  const status = document.querySelector<HTMLElement>('[data-filter-status]')

  const catalog = document.querySelector<HTMLElement>('[data-catalog]')

  const apply = () => {
    // Also reveals the desktop-only cards a phone leaves out.
    catalog?.toggleAttribute('data-searching', input.value.trim() !== '')
    let found = 0
    for (const card of cards) {
      const extra = card.dataset.filterExtra === 'true'
      const text = card.dataset.filterText ?? ''
      card.hidden = !isCardShown(text, input.value, extra)
      if (!card.hidden) found += 1
    }
    for (const group of document.querySelectorAll<HTMLElement>(
      '[data-filter-group]'
    )) {
      group.hidden = !group.querySelector('[data-filter-text]:not([hidden])')
    }
    if (status) {
      status.textContent = input.value ? describeFound(found) : ''
    }
  }

  input.addEventListener('input', apply)
  return { destroy: () => input.removeEventListener('input', apply) }
}
