// @vitest-environment happy-dom
/**
 * Unit tests for one quick-search round: request, render and notices.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-search-flow
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getParts } from '@search/components/quick-search/dom/elements'
import type { QuickSearchParts } from '@search/components/quick-search/dom/elements'
import { search } from '@search/components/quick-search/request/search-flow'
import { state } from '@search/components/quick-search/session/state'

const mocks = vi.hoisted(() => ({
  fetchAllGroups: vi.fn(),
  fetchCatalog: vi.fn(),
  renderGroups: vi.fn(),
  renderPreview: vi.fn(),
}))
vi.mock('@search/components/quick-search/request/requests', () => ({
  fetchAllGroups: mocks.fetchAllGroups,
  fetchCatalog: mocks.fetchCatalog,
}))
vi.mock('@search/components/quick-search/render/rows', () => ({
  renderGroups: mocks.renderGroups,
}))
vi.mock('@search/components/quick-search/preview/render', () => ({
  renderPreview: mocks.renderPreview,
}))

const ROW = { id: 'r1', title: 'Frieren' }

const mount = (q: string) => {
  document.body.innerHTML = `<dialog id="quick-search">
    <button data-qs-tab="all"><span data-qs-count></span></button>
    <input data-qs-input /><div data-qs-empty></div>
    <div data-qs-body><ul data-qs-results></ul></div>
    <div data-qs-status><p data-qs-status-title></p>
    <p data-qs-status-text></p><a data-qs-status-link></a></div>
    <a data-qs-all><span data-qs-all-label></span></a></dialog>`
  const parts = getParts() as QuickSearchParts
  parts.input.value = q
  return parts
}

beforeEach(() => {
  vi.clearAllMocks()
  state.scope = 'all'
  state.request = null
})

describe('quick-search search', () => {
  it('resets to the empty view below the minimum length', async () => {
    const parts = mount(' ab ')
    const previous = new AbortController()
    state.request = previous
    await search(parts)
    expect(previous.signal.aborted).toBe(true)
    expect(mocks.renderGroups).toHaveBeenCalledWith(parts, [])
    expect(parts.body.hidden).toBe(true)
    expect(parts.empty.hidden).toBe(false)
    expect(mocks.fetchAllGroups).not.toHaveBeenCalled()
  })

  it('renders every catalog on the All tab', async () => {
    const groups = [{ type: 'anime', label: 'Anime', rows: [ROW] }]
    mocks.fetchAllGroups.mockResolvedValue({ groups, totals: { all: 9 } })
    const parts = mount('frieren')
    await search(parts)
    expect(mocks.fetchAllGroups).toHaveBeenCalledWith(
      'frieren',
      2,
      expect.any(AbortSignal)
    )
    expect(mocks.renderPreview).toHaveBeenCalledWith(parts, ROW)
    expect(parts.status.hidden).toBe(true)
    expect(parts.allLabel.textContent).toBe('See all results')
    expect(parts.results.inert).toBe(false)
  })

  it('searches one catalog and shows its total', async () => {
    state.scope = 'manga'
    mocks.fetchCatalog.mockResolvedValue({ rows: [ROW], total: 31 })
    const parts = mount('berserk')
    await search(parts)
    expect(mocks.renderGroups).toHaveBeenCalledWith(parts, [
      { type: 'manga', label: '', rows: [ROW], total: 31 },
    ])
    expect(parts.allLabel.textContent).toBe('See all 31 results')
  })

  it('explains an empty catalog answer', async () => {
    state.scope = 'music'
    mocks.fetchCatalog.mockResolvedValue({ rows: [], total: 0 })
    const parts = mount('zzzz')
    await search(parts)
    expect(mocks.renderGroups).toHaveBeenCalledWith(parts, [])
    expect(mocks.renderPreview).toHaveBeenCalledWith(parts, undefined)
    expect(parts.statusTitle.textContent).toBe('No matches for “zzzz”')
    expect(parts.statusText.textContent).toContain('Check the spelling')
    expect(parts.status.hidden).toBe(false)
  })

  it('shows an outage notice when the request fails', async () => {
    mocks.fetchAllGroups.mockRejectedValue(new Error('503'))
    const parts = mount('frieren')
    await search(parts)
    expect(parts.statusTitle.textContent).toBe('Search is unavailable')
    expect(parts.results.inert).toBe(false)
  })

  it('stays quiet and loading when a newer search aborts it', async () => {
    mocks.fetchAllGroups.mockImplementation(
      (_q: string, _limit: number, signal: AbortSignal) =>
        new Promise((_, reject) =>
          signal.addEventListener('abort', () =>
            reject(new DOMException('aborted', 'AbortError'))
          )
        )
    )
    const parts = mount('frieren')
    const pending = search(parts)
    state.request?.abort()
    await pending
    expect(mocks.renderGroups).not.toHaveBeenCalled()
    expect(parts.statusTitle.textContent).toBe('')
    expect(parts.results.inert).toBe(true)
  })
})
