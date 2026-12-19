// @vitest-environment happy-dom
/**
 * Unit tests for loading and running the quick-search trending chips.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-trending-dom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { QuickSearchParts } from '@search/components/quick-search/dom/elements'
import {
  loadTrending,
  runTrend,
} from '@search/components/quick-search/idle/trending'
import { state } from '@search/components/quick-search/session/state'

const { search } = vi.hoisted(() => ({ search: vi.fn() }))
vi.mock('@search/components/quick-search/request/search-flow', () => ({
  search,
}))

const mount = () => {
  document.body.innerHTML = `<dialog id="quick-search">
    <button data-qs-tab="all"></button><button data-qs-tab="manga"></button>
    <input data-qs-input />
    <section data-qs-trending hidden><ul data-qs-trending-list></ul></section>
  </dialog>`
  const get = (selector: string) => document.querySelector(selector)
  return {
    dialog: get('dialog'),
    input: get('input'),
    trending: get('[data-qs-trending]'),
    trendingList: get('ul'),
  } as unknown as QuickSearchParts
}

const answer = (body: unknown, ok = true) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok, json: async () => body }))
  )

beforeEach(() => {
  state.scope = 'all'
  search.mockClear()
  window.sessionStorage.clear()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('loadTrending', () => {
  it('does nothing when the block is not rendered', async () => {
    answer({ data: [] })
    await loadTrending({ trending: null, trendingList: null } as never)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('renders one chip per trending query', async () => {
    answer({ data: [{ type: 'manga', query: 'berserk' }, { type: 'x' }] })
    const parts = mount()
    await loadTrending(parts)
    expect(fetch).toHaveBeenCalledWith('/api/search/trending?limit=8')
    const chips = [...(parts.trendingList?.querySelectorAll('button') ?? [])]
    expect(chips).toHaveLength(1)
    expect(chips[0]?.dataset.qsTrend).toBe('berserk')
    expect(chips[0]?.dataset.qsTrendScope).toBe('manga')
    expect(chips[0]?.getAttribute('type')).toBe('button')
    expect(chips[0]?.textContent).toBe('berserkManga')
    expect(parts.trending?.hidden).toBe(false)
  })

  it('stays hidden when nothing trends or the call fails', async () => {
    const parts = mount()
    answer({ data: [] })
    await loadTrending(parts)
    expect(parts.trending?.hidden).toBe(true)
    answer({ data: [{ type: 'anime', query: 'x' }] }, false)
    await loadTrending(parts)
    expect(parts.trending?.hidden).toBe(true)
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    await expect(loadTrending(parts)).resolves.toBeUndefined()
  })
})

describe('runTrend', () => {
  it('runs the chip query in its tab', () => {
    const parts = mount()
    const focus = vi.spyOn(parts.input, 'focus')
    const chip = document.createElement('button')
    chip.dataset.qsTrend = 'berserk'
    chip.dataset.qsTrendScope = 'manga'
    runTrend(parts, chip)
    expect(state.scope).toBe('manga')
    expect(parts.input.value).toBe('berserk')
    expect(search).toHaveBeenCalledWith(parts)
    expect(focus).toHaveBeenCalled()
    expect(window.sessionStorage).toHaveLength(1)
  })

  it('clears the input for a chip without a query', () => {
    const parts = mount()
    parts.input.value = 'old'
    const chip = document.createElement('button')
    chip.dataset.qsTrendScope = 'anime'
    runTrend(parts, chip)
    expect(parts.input.value).toBe('')
  })
})
