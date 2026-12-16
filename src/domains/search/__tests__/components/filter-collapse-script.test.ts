// @vitest-environment happy-dom
/**
 * Unit tests for the folded filter groups memory script.
 *
 * @module domains/search/__tests__/components/filter-collapse-script
 */
import { initFilterCollapse } from '@search/components/search-filters/collapse'
import { SEARCH_FILTERS_COLLAPSED_KEY } from '@search/constants'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const group = (name: string) =>
  document.querySelector(
    `details[data-filter-group="${name}"]`
  ) as HTMLDetailsElement

const toggle = (target: Element) => target.dispatchEvent(new Event('toggle'))
const stored = () => localStorage.getItem(SEARCH_FILTERS_COLLAPSED_KEY)

// Node >= 25 ships a global `localStorage` getter that is undefined without
// `--localstorage-file` and shadows happy-dom's, so storage is stubbed.
const memory = new Map<string, string>()
const storage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => void memory.set(key, value),
}

beforeEach(() => {
  memory.clear()
  vi.stubGlobal('localStorage', storage)
  document.body.innerHTML = `
    <details data-filter-group="genre" open></details>
    <details data-filter-group="status" open></details>
    <details data-filter-group open></details>
    <details id="plain" open></details>
    <div id="div"></div>
  `
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('initFilterCollapse', () => {
  it('folds the remembered groups on init and after a swap', () => {
    localStorage.setItem(SEARCH_FILTERS_COLLAPSED_KEY, '["genre"]')
    initFilterCollapse()
    expect(group('genre').open).toBe(false)
    expect(group('status').open).toBe(true)
    group('genre').open = true
    localStorage.setItem(SEARCH_FILTERS_COLLAPSED_KEY, '["genre"]')
    document.dispatchEvent(new Event('astro:after-swap'))
    expect(group('genre').open).toBe(false)
  })

  it('stores folded groups and forgets reopened ones', () => {
    initFilterCollapse()
    group('status').open = false
    toggle(group('status'))
    expect(JSON.parse(stored() ?? '[]')).toEqual(['status'])
    group('status').open = true
    toggle(group('status'))
    expect(JSON.parse(stored() ?? '[]')).toEqual([])
  })

  it('stores a nameless group under an empty name', () => {
    initFilterCollapse()
    const nameless = document.querySelector(
      'details[data-filter-group=""]'
    ) as HTMLDetailsElement
    nameless.open = false
    toggle(nameless)
    expect(JSON.parse(stored() ?? '[]')).toEqual([''])
  })

  it('ignores toggles of other elements', () => {
    initFilterCollapse()
    toggle(document.getElementById('plain') as Element)
    toggle(document.getElementById('div') as Element)
    expect(stored()).toBeNull()
  })

  it('keeps groups open and working without storage', () => {
    vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    initFilterCollapse()
    expect(group('genre').open).toBe(true)
    group('genre').open = false
    expect(() => toggle(group('genre'))).not.toThrow()
  })
})
