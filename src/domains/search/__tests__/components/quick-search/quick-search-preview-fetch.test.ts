/**
 * Unit tests for the quick-search preview loader.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-preview-fetch
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  cancelPreview,
  getCachedPreview,
  requestPreview,
} from '@search/components/quick-search/preview/fetch'
import type { QuickSearchRow } from '@search/utils/search-rows'

const row = (type: QuickSearchRow['type'], id: number): QuickSearchRow => ({
  id: `${type}-${id}`,
  type,
  title: 'x',
  meta: '',
  thumb: 'poster',
  href: '/',
})

const reply = (data: unknown, status = 200) =>
  new Response(JSON.stringify({ data, status }), { status })

const studio = { type: 'studios', about: null, established: null }

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  cancelPreview()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('requestPreview', () => {
  it('fetches once typing settles and caches the payload', async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(studio))
    vi.stubGlobal('fetch', fetchMock)
    const onLoad = vi.fn()

    requestPreview(row('studios', 11), onLoad)
    expect(fetchMock).not.toHaveBeenCalled()
    await vi.runAllTimersAsync()

    expect(fetchMock.mock.calls[0][0]).toBe(
      '/api/search/preview?type=studios&id=11'
    )
    expect(onLoad).toHaveBeenCalledWith(studio)
    expect(getCachedPreview(row('studios', 11))).toEqual(studio)
  })

  it('only loads the last row when the focus moves fast', async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(studio))
    vi.stubGlobal('fetch', fetchMock)
    const first = vi.fn()
    const last = vi.fn()

    requestPreview(row('studios', 1), first)
    requestPreview(row('studios', 2), last)
    await vi.runAllTimersAsync()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(first).not.toHaveBeenCalled()
    expect(last).toHaveBeenCalledTimes(1)
  })

  it('aborts the request in flight when another row is activated', async () => {
    let signal: AbortSignal | undefined
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, init: RequestInit) => {
        signal ??= init.signal ?? undefined
        return new Promise(() => {})
      })
    )

    const stale = vi.fn()
    requestPreview(row('studios', 3), stale)
    await vi.runAllTimersAsync()
    requestPreview(row('studios', 4), vi.fn())
    await vi.runAllTimersAsync()

    expect(signal?.aborted).toBe(true)
    expect(stale).not.toHaveBeenCalled()
  })

  it('keeps the row panel when the request fails or mismatches', async () => {
    const onLoad = vi.fn()
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(reply(null, 503))
        .mockResolvedValueOnce(reply({ type: 'anime' }))
    )

    requestPreview(row('staff', 5), onLoad)
    await vi.runAllTimersAsync()
    requestPreview(row('staff', 6), onLoad)
    await vi.runAllTimersAsync()

    expect(onLoad.mock.calls).toEqual([[undefined], [undefined]])
    expect(getCachedPreview(row('staff', 5))).toBeUndefined()
  })
})
