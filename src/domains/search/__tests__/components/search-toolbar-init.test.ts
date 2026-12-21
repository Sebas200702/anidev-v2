// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'

const store = new Map<string, string>()

const load = () => import('@search/components/search-toolbar/script')
const render = (current = 'default') => {
  const link = (key: string, href: string) =>
    `<a data-sort-key="${key}" href="${href}" ${key === current ? 'aria-current="true"' : ''}>${key}</a>`
  document.body.innerHTML = `<div data-search-toolbar>
    ${link('default', '/search/anime')}${link('score', '/search/anime/sort-score')}
    <input type="radio" id="search-view-list" />
  </div>`
}

beforeEach(() => {
  vi.resetModules()
  store.clear()
  vi.stubGlobal('sessionStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  })
  delete document.documentElement.dataset.searchView
  delete document.documentElement.dataset.searchSort
  history.replaceState(null, '', '/search/anime')
})

describe('findPreferredSortHref', () => {
  it.each([undefined, 'default'])('ignores the preference %s', async (sort) => {
    const { findPreferredSortHref } = await load()
    render()
    expect(
      findPreferredSortHref(
        document.querySelector('[data-search-toolbar]') as Element,
        sort
      )
    ).toBeUndefined()
  })

  it('has no link for an order the toolbar does not offer', async () => {
    const { findPreferredSortHref } = await load()
    render()
    expect(
      findPreferredSortHref(
        document.querySelector('[data-search-toolbar]') as Element,
        'year'
      )
    ).toBeUndefined()
  })

  it('does not move a search the person left in its default order', async () => {
    const { findPreferredSortHref, KEPT_DEFAULT_KEY } = await load()
    render()
    store.set(KEPT_DEFAULT_KEY, '/search/anime')
    expect(
      findPreferredSortHref(
        document.querySelector('[data-search-toolbar]') as Element,
        'score'
      )
    ).toBeUndefined()
  })
})

describe('initSearchPreferences', () => {
  it('applies the preferences now and after each navigation', async () => {
    const { initSearchPreferences } = await load()
    render()
    document.documentElement.dataset.searchView = 'list'
    const spy = vi
      .spyOn(window.location, 'replace')
      .mockImplementation(() => {})
    initSearchPreferences()
    expect(
      (document.getElementById('search-view-list') as HTMLInputElement).checked
    ).toBe(true)
    document.documentElement.dataset.searchSort = 'score'
    document.dispatchEvent(new Event('astro:page-load'))
    expect(spy).toHaveBeenCalledWith('/search/anime/sort-score')
  })

  it('watches the page only once', async () => {
    const { initSearchPreferences } = await load()
    render()
    const add = vi.spyOn(document, 'addEventListener')
    initSearchPreferences()
    initSearchPreferences()
    expect(add.mock.calls.filter(([name]) => name === 'click')).toHaveLength(1)
  })

  it('remembers when the person chooses the default order', async () => {
    const { initSearchPreferences, KEPT_DEFAULT_KEY } = await load()
    render('score')
    initSearchPreferences()
    ;(document.querySelector('[data-sort-key=default]') as HTMLElement).click()
    expect(store.get(KEPT_DEFAULT_KEY)).toBe('/search/anime')
  })

  it('ignores clicks on other links', async () => {
    const { initSearchPreferences, KEPT_DEFAULT_KEY } = await load()
    render('score')
    initSearchPreferences()
    ;(document.querySelector('[data-sort-key=score]') as HTMLElement).click()
    document.body.click()
    expect(store.has(KEPT_DEFAULT_KEY)).toBe(false)
  })

  it('survives blocked storage', async () => {
    const { initSearchPreferences } = await load()
    render()
    document.documentElement.dataset.searchSort = 'score'
    vi.stubGlobal('sessionStorage', {
      getItem: () => {
        throw new Error('blocked')
      },
    })
    expect(() => initSearchPreferences()).not.toThrow()
  })
})
