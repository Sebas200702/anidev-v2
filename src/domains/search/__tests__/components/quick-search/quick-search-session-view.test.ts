// @vitest-environment happy-dom
/**
 * Unit tests for restoring the kept query and tab into the modal.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-session-view
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { getParts } from '@search/components/quick-search/dom/elements'
import type { QuickSearchParts } from '@search/components/quick-search/dom/elements'
import { readSearchSession } from '@search/components/quick-search/session/storage'
import {
  rememberSearch,
  restoreSearch,
  selectScope,
} from '@search/components/quick-search/session/view'
import { state } from '@search/components/quick-search/session/state'

const mount = () => {
  document.body.innerHTML = `<dialog id="quick-search">
    <button data-qs-tab="all"></button><button data-qs-tab="manga"></button>
    <input data-qs-input /><div data-qs-empty></div>
    <div data-qs-body><ul data-qs-results></ul></div>
    <div data-qs-status><p data-qs-status-title></p>
    <p data-qs-status-text></p><a data-qs-status-link></a></div>
    <a data-qs-all><span data-qs-all-label></span></a></dialog>`
  return getParts() as QuickSearchParts
}

const tabs = (parts: QuickSearchParts) =>
  [...parts.dialog.querySelectorAll('[data-qs-tab]')].map((tab) =>
    tab.getAttribute('aria-selected')
  )

beforeEach(() => {
  window.sessionStorage.clear()
  state.scope = 'all'
})

describe('quick-search session view', () => {
  it('selects a tab and makes it the active catalog', () => {
    const parts = mount()
    selectScope(parts, 'manga')
    expect(state.scope).toBe('manga')
    expect(tabs(parts)).toEqual(['false', 'true'])
  })

  it('remembers the input and tab in session storage', () => {
    const parts = mount()
    parts.input.value = 'berserk'
    selectScope(parts, 'manga')
    rememberSearch(parts)
    expect(readSearchSession(window.sessionStorage)).toEqual({
      q: 'berserk',
      scope: 'manga',
    })
  })

  it('refills the input with the cursor at the end', () => {
    const parts = mount()
    parts.input.value = 'berserk'
    selectScope(parts, 'manga')
    rememberSearch(parts)
    parts.input.value = ''
    state.scope = 'all'
    restoreSearch(parts)
    expect(state.scope).toBe('manga')
    expect(parts.input.value).toBe('berserk')
    expect(parts.input.selectionStart).toBe(7)
  })

  it('keeps a typed query and leaves an empty session alone', () => {
    const parts = mount()
    restoreSearch(parts)
    expect(parts.input.value).toBe('')
    expect(tabs(parts)).toEqual(['true', 'false'])
    parts.input.value = 'naruto'
    rememberSearch(parts)
    parts.input.value = 'typed'
    restoreSearch(parts)
    expect(parts.input.value).toBe('typed')
  })
})
