// @vitest-environment happy-dom
/**
 * Unit tests for the quick-search recent searches block.
 *
 * @module shared/__tests__/components/quick-search-history
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { QuickSearchParts } from '@components/quick-search/dom/elements'
import { loadHistory } from '@components/quick-search/idle/history'

const mount = () => {
  document.body.innerHTML =
    '<section data-qs-history hidden><ul data-qs-history-list></ul></section>'
  const history = document.querySelector<HTMLElement>('[data-qs-history]')
  const historyList = document.querySelector<HTMLUListElement>('ul')
  return { history, historyList } as unknown as QuickSearchParts
}

const answer = (body: unknown, ok = true) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok, json: async () => body }))
  )

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('loadHistory', () => {
  it('does nothing when the block is not rendered', async () => {
    answer({ data: [] })
    await loadHistory({ history: null, historyList: null } as never)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('lists recent queries with their catalog label and link', async () => {
    answer({
      data: [
        { scope: 'manga', query: 'berserk' },
        { scope: 'podcasts', query: 'odd' },
        { scope: 'anime', query: null },
      ],
    })
    const parts = mount()
    await loadHistory(parts)
    expect(fetch).toHaveBeenCalledWith('/api/search-history?limit=5')
    const links = [...(parts.historyList?.querySelectorAll('a') ?? [])]
    expect(links).toHaveLength(2)
    expect(links[0]?.textContent).toBe('berserkManga')
    expect(links[0]?.getAttribute('href')).toContain('berserk')
    expect(links[1]?.textContent).toBe('oddpodcasts')
    expect(links[0]?.querySelector('svg')).not.toBeNull()
    expect(parts.history?.hidden).toBe(false)
  })

  it('stays hidden with no saved queries', async () => {
    answer({ data: [{ scope: 'anime', query: '' }] })
    const parts = mount()
    await loadHistory(parts)
    expect(parts.history?.hidden).toBe(true)
    expect(parts.historyList?.children).toHaveLength(0)
  })

  it('stays hidden for anonymous visitors', async () => {
    answer({ data: [{ scope: 'anime', query: 'x' }] }, false)
    const parts = mount()
    await loadHistory(parts)
    expect(parts.history?.hidden).toBe(true)
  })

  it('swallows network failures', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('offline')
      })
    )
    const parts = mount()
    await expect(loadHistory(parts)).resolves.toBeUndefined()
    expect(parts.history?.hidden).toBe(true)
  })
})
