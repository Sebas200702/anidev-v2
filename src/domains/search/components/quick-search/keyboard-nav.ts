/**
 * Arrow and Enter handling of the quick-search input.
 *
 * @module domains/search/components/quick-search/keyboard-nav
 */
import { navigate } from 'astro:transitions/client'
import { setActiveRow } from './render'
import { getOptions } from './dom'
import type { QuickSearchParts } from './dom'
import { getFullSearchHref, state } from './session'

export const onArrow = (parts: QuickSearchParts, event: KeyboardEvent) => {
  const count = getOptions(parts).length
  if (!count || parts.results.inert) return
  event.preventDefault()
  const step = event.key === 'ArrowDown' ? 1 : -1
  state.active = (state.active + step + count) % count
  setActiveRow(parts, state.active)
}

export const onEnter = (parts: QuickSearchParts, event: KeyboardEvent) => {
  event.preventDefault()
  const q = parts.input.value.trim()
  const row = parts.results.inert
    ? null
    : getOptions(parts)[state.active]?.querySelector('a')
  const href =
    !event.shiftKey && row ? row.getAttribute('href') : getFullSearchHref(q)
  if (href) void navigate(href)
}
