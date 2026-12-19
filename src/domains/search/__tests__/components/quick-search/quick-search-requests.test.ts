/**
 * Unit tests for the quick-search request helpers.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-requests
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  fetchAllGroups,
  fetchCatalog,
} from '@search/components/quick-search/request/requests'

const reply = (data: unknown[], total = data.length) =>
  new Response(JSON.stringify({ data, meta: { total } }), { status: 200 })

const anime = { malId: 1, title: 'Frieren', type: 'TV', year: 2023 }
const studio = { malId: 11, name: 'Madhouse', works: 381 }

afterEach(() => vi.unstubAllGlobals())

describe('fetchCatalog', () => {
  it('requests one catalog and maps its rows and total', async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply([anime], 4))
    vi.stubGlobal('fetch', fetchMock)
    const page = await fetchCatalog('anime', 'frie', 5)
    expect(fetchMock.mock.calls[0][0]).toBe(
      '/api/search?q=frie&type=anime&limit=5'
    )
    expect(page.total).toBe(4)
    expect(page.rows[0].id).toBe('anime-1')
  })

  it('throws on a non-OK answer', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('', { status: 503 }))
    )
    await expect(fetchCatalog('anime', 'frie', 5)).rejects.toThrow('503')
  })
})

describe('fetchAllGroups', () => {
  const allReply = (
    groups: { type: string; list: unknown[]; total: number; error?: boolean }[]
  ) =>
    new Response(
      JSON.stringify({
        data: groups.map((group) => ({ error: false, ...group })),
        meta: { stale: false },
      }),
      { status: 200 }
    )

  it('makes one request to the all-catalogs endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue(allReply([]))
    vi.stubGlobal('fetch', fetchMock)
    const controller = new AbortController()
    await fetchAllGroups('frie', 2, controller.signal)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/search/all?q=frie&limit=2')
    expect(fetchMock.mock.calls[0][1]).toEqual({ signal: controller.signal })
  })

  it('keeps catalogs with hits, in order, and reports every total', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        allReply([
          { type: 'anime', list: [anime], total: 4 },
          { type: 'manga', list: [], total: 0 },
          { type: 'studios', list: [studio], total: 1 },
        ])
      )
    )
    const { groups, totals } = await fetchAllGroups('frie', 2)
    expect(groups.map((group) => group.type)).toEqual(['anime', 'studios'])
    expect(groups[0].label).toBe('Anime')
    expect(groups[0].rows[0].id).toBe('anime-1')
    expect(totals).toMatchObject({ anime: 4, studios: 1, manga: 0, all: 5 })
  })

  it('skips a failing catalog instead of failing the whole tab', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        allReply([
          { type: 'anime', list: [anime], total: 1 },
          { type: 'music', list: [], total: 0, error: true },
        ])
      )
    )
    const { groups, totals } = await fetchAllGroups('frie', 2)
    expect(groups.map((group) => group.type)).toEqual(['anime'])
    expect(totals).not.toHaveProperty('music')
  })

  it('ignores catalogs the modal does not know', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          allReply([{ type: 'podcasts', list: [anime], total: 9 }])
        )
    )
    const { groups, totals } = await fetchAllGroups('frie', 2)
    expect(groups).toEqual([])
    expect(totals).toEqual({ all: 0 })
  })

  it('fails when every catalog fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          allReply([{ type: 'anime', list: [], total: 0, error: true }])
        )
    )
    await expect(fetchAllGroups('frie', 2)).rejects.toThrow()
  })

  it('fails on a non-OK answer', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('', { status: 503 }))
    )
    await expect(fetchAllGroups('frie', 2)).rejects.toThrow('503')
  })
})
