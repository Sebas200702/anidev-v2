import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const store = vi.hoisted(() => new Map<string, unknown>())

vi.mock('@lib/cache', () => ({
  CacheKeyPrefix: { SkipTimes: 'skip-times' },
  CacheTtl: { Long: 86400, Medium: 3600 },
  cacheGet: vi.fn(async (key: string) => store.get(key) ?? null),
  cacheSet: vi.fn(async (key: string, value: unknown) => {
    store.set(key, value)
  }),
}))
vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn() },
}))

import { skipTimesService } from '@anime/services/skip-times'
import { CACHE_VERSIONS } from '@lib/cache/versions'

const aniSkipBody = {
  found: true,
  results: [
    {
      skipType: 'op',
      interval: { startTime: 3.221, endTime: 93.221 },
      episodeLength: 1559.949,
    },
    {
      skipType: 'ed',
      interval: { startTime: 1460, endTime: 1560 },
      episodeLength: 1561,
    },
  ],
}

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status })

describe('skipTimesService.getSegments', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    store.clear()
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('requests AniSkip with the real rounded duration and maps the result', async () => {
    fetchMock.mockResolvedValue(jsonResponse(aniSkipBody))

    const segments = await skipTimesService.getSegments(52991, 1, 1559.935)

    const url = new URL(fetchMock.mock.calls[0]?.[0] as string)
    expect(url.pathname).toBe('/v2/skip-times/52991/1')
    expect(url.searchParams.get('episodeLength')).toBe('1560')
    expect(url.searchParams.getAll('types')).toContain('op')
    expect(segments.map((s) => s.kind)).toEqual(['Opening', 'Ending'])
  })

  it('serves the second identical call from cache', async () => {
    fetchMock.mockResolvedValue(jsonResponse(aniSkipBody))
    await skipTimesService.getSegments(52991, 1, 1559.9)
    await skipTimesService.getSegments(52991, 1, 1559.9)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('caches under the versioned key', async () => {
    fetchMock.mockResolvedValue(jsonResponse(aniSkipBody))
    await skipTimesService.getSegments(52991, 1, 1559.9)
    expect([...store.keys()]).toEqual([
      `skip-times:v${CACHE_VERSIONS.skipTimes}:52991:1:1560`,
    ])
  })

  it('returns no segments and does not cache on upstream failure', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 500))
    expect(await skipTimesService.getSegments(1, 1, 1500)).toEqual([])
    expect(store.size).toBe(0)

    fetchMock.mockRejectedValue(new Error('network down'))
    expect(await skipTimesService.getSegments(1, 1, 1500)).toEqual([])
    expect(store.size).toBe(0)
  })

  it('treats a 404 as "none found" and caches that', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ found: false }, 404))
    expect(await skipTimesService.getSegments(1, 9, 1500)).toEqual([])
    expect(store.size).toBe(1)
  })
})
