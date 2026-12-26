// @vitest-environment happy-dom
/**
 * @module domains/search/__tests__/components/search-toolbar-script
 */
import {
  applySearchPreferences,
  KEPT_DEFAULT_KEY,
} from '@search/components/search-toolbar/script'
import { beforeEach, expect, it, vi } from 'vitest'

const render = (hasQuery = false, current = 'default') => {
  const link = (key: string, href: string) =>
    `<a data-sort-key="${key}" href="${href}" ${key === current ? 'aria-current="true"' : ''}></a>`
  document.body.innerHTML = `<div data-search-toolbar ${hasQuery ? 'data-has-query' : ''}>
    ${link('default', '/search/anime')}${link('score', '/search/anime/sort-score')}
    <input type="radio" name="search-view" id="search-view-grid" checked />
    <input type="radio" name="search-view" id="search-view-list" />
  </div>`
}

beforeEach(() => {
  sessionStorage.clear()
  delete document.documentElement.dataset.searchView
  delete document.documentElement.dataset.searchSort
  history.replaceState(null, '', '/search/anime')
})

it('checks the list radio when the person prefers a list', () => {
  render()
  document.documentElement.dataset.searchView = 'list'
  applySearchPreferences(vi.fn())
  expect(
    (document.getElementById('search-view-list') as HTMLInputElement).checked
  ).toBe(true)
})

it('lets a chosen grid win over a page that opens as a list', () => {
  render()
  const list = document.getElementById('search-view-list') as HTMLInputElement
  list.checked = true
  document.documentElement.dataset.searchView = 'grid'
  applySearchPreferences(vi.fn())
  expect(list.checked).toBe(false)
})

it('moves a search without an order to the preferred one', () => {
  render()
  document.documentElement.dataset.searchSort = 'score'
  const go = vi.fn()
  applySearchPreferences(go)
  expect(go).toHaveBeenCalledWith('/search/anime/sort-score')
})

it('leaves alone a search with an explicit order, a query or a kept default', () => {
  document.documentElement.dataset.searchSort = 'score'
  const go = vi.fn()
  render(false, 'score')
  applySearchPreferences(go)
  render(true)
  applySearchPreferences(go)
  render()
  sessionStorage.setItem(KEPT_DEFAULT_KEY, '/search/anime')
  applySearchPreferences(go)
  expect(go).not.toHaveBeenCalled()
})
