// @vitest-environment happy-dom
/**
 * Unit tests for the quick-search recent searches block.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-history
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { QuickSearchParts } from '@search/components/quick-search/dom/elements'
import {
  invalidateHistoryCache,
  loadHistory,
} from '@search/components/quick-search/idle/history'
import {
  clearCachedShell,
  SESSION_HINT_COOKIE,
} from '@utils/client-session/storage'

const mount = () => {
  document.body.innerHTML =
    '<section data-qs-history hidden><ul data-qs-history-list></ul></section>'
  const history = document.querySelector<HTMLElement>('[data-qs-history]')
  const historyList = document.querySelector<HTMLUListElement>('ul')
  return { history, historyList } as unknown as QuickSearchParts
}

const signInHint = () => {
  // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API is not Baseline in every target browser
  document.cookie = `${SESSION_HINT_COOKIE}=1; Path=/`
}

const answer = (body: unknown, ok = true) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok, json: async () => body }))
  )

afterEach(() => {
  invalidateHistoryCache()
  clearCachedShell()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('loadHistory', () => {
  it('does nothing when the block is not rendered', async () => {
    signInHint()
    answer({ data: [] })
    await loadHistory({ history: null, historyList: null } as never)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('skips fetching completely for anonymous visitors', async () => {
    answer({ data: [{ scope: 'anime', query: 'x' }] })
    const parts = mount()
    await loadHistory(parts)
    expect(fetch).not.toHaveBeenCalled()
    expect(parts.history?.hidden).toBe(true)
  })

  it('lists recent queries with their catalog label and link', async () => {
    signInHint()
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

  it('memoizes fetched history for 60s and refetches after invalidation or TTL', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_700_000_000_000)
    signInHint()
    answer({ data: [{ scope: 'anime', query: 'frieren' }] })

    const parts = mount()
    await loadHistory(parts)
    expect(fetch).toHaveBeenCalledTimes(1)

    await loadHistory(parts)
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(parts.history?.hidden).toBe(false)

    invalidateHistoryCache()
    await loadHistory(parts)
    expect(fetch).toHaveBeenCalledTimes(2)

    vi.advanceTimersByTime(60_001)
    await loadHistory(parts)
    expect(fetch).toHaveBeenCalledTimes(3)
  })

  it('stays hidden with no saved queries', async () => {
    signInHint()
    answer({ data: [{ scope: 'anime', query: '' }] })
    const parts = mount()
    await loadHistory(parts)
    expect(parts.history?.hidden).toBe(true)
    expect(parts.historyList?.children).toHaveLength(0)
  })

  it('stays hidden when the API returns non-OK', async () => {
    signInHint()
    answer({ data: [{ scope: 'anime', query: 'x' }] }, false)
    const parts = mount()
    await loadHistory(parts)
    expect(parts.history?.hidden).toBe(true)
  })

  it('swallows network failures', async () => {
    signInHint()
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
