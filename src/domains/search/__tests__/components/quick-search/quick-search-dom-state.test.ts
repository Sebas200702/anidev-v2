// @vitest-environment happy-dom
/**
 * Unit tests for the quick-search DOM lookups and view state switches.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-dom-state
 */
import { beforeEach, describe, expect, it } from 'vitest'
import {
  getOptions,
  getParts,
  make,
  setTabCounts,
} from '@search/components/quick-search/dom/elements'
import type { QuickSearchParts } from '@search/components/quick-search/dom/elements'
import {
  getFullSearchHref,
  startLoading,
  stopLoading,
  showStatus,
  showView,
  state,
  updateFooter,
} from '@search/components/quick-search/session/state'

const DIALOG = `<dialog id="quick-search">
  <div data-qs-loader></div>
  <button data-qs-tab="all"><span data-qs-count></span></button>
  <button data-qs-tab="anime"><span data-qs-count></span></button>
  <button data-qs-tab="manga"></button>
  <input data-qs-input />
  <div data-qs-empty></div>
  <div data-qs-body><ul data-qs-results></ul></div>
  <div data-qs-status><p data-qs-status-title></p><p data-qs-status-text></p>
  <a data-qs-status-link></a></div>
  <a data-qs-all><span data-qs-all-label></span></a>
</dialog>`

const mount = () => {
  document.body.innerHTML = DIALOG
  return getParts() as QuickSearchParts
}

beforeEach(() => {
  state.scope = 'all'
})

describe('quick-search dom', () => {
  it('answers null while any required part is missing', () => {
    document.body.innerHTML = ''
    expect(getParts()).toBeNull()
    document.body.innerHTML = DIALOG.replace('data-qs-all-label', 'x')
    expect(getParts()).toBeNull()
  })

  it('finds every part, optional ones as null when absent', () => {
    const parts = mount()
    expect(parts.input.tagName).toBe('INPUT')
    expect(parts.loader).not.toBeNull()
    expect(parts.preview).toBeNull()
    expect(parts.historyList).toBeNull()
  })

  it('builds elements with and without text', () => {
    expect(make('p', 'a b', 'hi').outerHTML).toBe('<p class="a b">hi</p>')
    expect(make('span', '').textContent).toBe('')
  })

  it('lists only option rows and writes tab badges', () => {
    const parts = mount()
    parts.results.innerHTML =
      '<li role="presentation"></li><li role="option"></li><li role="option"></li>'
    expect(getOptions(parts)).toHaveLength(2)
    setTabCounts(parts, { anime: 12 })
    const badges = parts.dialog.querySelectorAll('[data-qs-count]')
    expect(badges[0]?.textContent).toBe('')
    expect(badges[1]?.textContent).toBe('12')
  })
})

describe('quick-search state', () => {
  it('links the full search page for the current tab', () => {
    state.scope = 'all'
    expect(getFullSearchHref('')).toBe('/search')
    expect(getFullSearchHref('frieren')).toBe('/search?q=frieren&type=all')
    state.scope = 'manga'
    expect(getFullSearchHref('')).toBe('/search/manga')
    expect(getFullSearchHref('frieren')).toBe('/search?q=frieren&type=manga')
    state.scope = 'studios'
    expect(getFullSearchHref('mappa')).toBe('/search?q=mappa&type=studios')
  })

  it('shows and hides the status notice', () => {
    const parts = mount()
    showStatus(parts, 'No matches', 'Try again', '/x')
    expect(parts.status.hidden).toBe(false)
    expect(parts.body.hidden).toBe(true)
    expect(parts.statusText.textContent).toBe('Try again')
    expect(parts.statusLink.getAttribute('href')).toBe('/x')
    parts.body.hidden = false
    showStatus(parts, '')
    expect(parts.status.hidden).toBe(true)
    expect(parts.body.hidden).toBe(false)
    expect(parts.statusLink.getAttribute('href')).toBe('/search/anime')
  })

  it('freezes the list while loading, with or without a loader', () => {
    const parts = mount()
    startLoading(parts)
    expect(parts.results.inert).toBe(true)
    expect(parts.status.getAttribute('aria-busy')).toBe('true')
    expect(parts.loader?.dataset.active).toBe('true')
    stopLoading({ ...parts, loader: null })
    expect(parts.results.getAttribute('aria-busy')).toBe('false')
    expect(parts.loader?.dataset.active).toBe('true')
  })

  it('switches between the empty and results views', () => {
    const parts = mount()
    showView(parts, 'results')
    expect(parts.empty.hidden).toBe(true)
    expect(parts.input.getAttribute('aria-expanded')).toBe('true')
    showView(parts, 'empty')
    expect(parts.body.hidden).toBe(true)
    expect(parts.input.getAttribute('aria-expanded')).toBe('false')
  })

  it('labels the footer link by query and total', () => {
    const parts = mount()
    updateFooter(parts, '')
    expect(parts.allLabel.textContent).toBe('Advanced search')
    updateFooter(parts, 'naruto', 42)
    expect(parts.allLabel.textContent).toBe('See all 42 results')
    updateFooter(parts, 'naruto', 0)
    expect(parts.allLabel.textContent).toBe('See all results')
  })
})
