/**
 * Page result store/read of the image search (S26).
 *
 * @module domains/search/__tests__/services/image-search-cached-result
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
    REDIS_URL: 'redis://localhost:6379',
    APP_BASE_URL: 'http://localhost:4321',
    BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-test-secret',
    LOG_LEVEL: 'silent',
  },
}))

const { readResultById, storeResultForPage } = await import(
  '@search/services/image-search/cached-result'
)
const { parseResultId } = await import(
  '@search/services/image-search/result-id'
)

const base = {
  layer: 'trace_moe' as const,
  confident: true,
  layersTried: ['trace_moe' as const],
  results: [{ mal_id: 1 }],
  traceMoe: null,
  detections: [],
  llmHint: null,
}
const result = base as never
const HEX = 'b'.repeat(64)

describe('storeResultForPage', () => {
  it('stores the result under the id key for 24 h and returns the id', async () => {
    const cacheSet = vi.fn().mockResolvedValue(undefined)
    const id = await storeResultForPage(
      'auto',
      { bytes: new Uint8Array([9]) },
      result,
      { cacheSet }
    )
    expect(id).toMatch(/^auto-[0-9a-f]{64}$/)
    const parsed = parseResultId(id as string)
    expect(cacheSet).toHaveBeenCalledWith(
      `image-search:page:v1:auto:${parsed?.hash}`,
      result,
      { ttlSeconds: 86_400 }
    )
  })

  it('uses the 10 min TTL for no-match results', async () => {
    const cacheSet = vi.fn().mockResolvedValue(undefined)
    await storeResultForPage(
      'auto',
      { bytes: new Uint8Array([9]) },
      { ...base, results: [] } as never,
      { cacheSet }
    )
    expect(cacheSet.mock.calls[0][2]).toEqual({ ttlSeconds: 600 })
  })

  it('returns the id even when the cache write fails, null for empty input', async () => {
    const cacheSet = vi.fn().mockRejectedValue(new Error('down'))
    await expect(
      storeResultForPage('auto', { url: 'https://x.test/a.png' }, result, {
        cacheSet,
      })
    ).resolves.toMatch(/^auto-/)
    await expect(
      storeResultForPage('auto', {}, result, { cacheSet })
    ).resolves.toBeNull()
  })
})

describe('readResultById', () => {
  it('returns the cached result on a hit', async () => {
    const cacheGet = vi.fn().mockResolvedValue(result)
    await expect(readResultById(`auto-${HEX}`, { cacheGet })).resolves.toBe(
      result
    )
    expect(cacheGet).toHaveBeenCalledWith(`image-search:page:v1:auto:${HEX}`)
  })

  it('returns null on a miss, a cache failure or an invalid id', async () => {
    await expect(
      readResultById(`auto-${HEX}`, {
        cacheGet: vi.fn().mockResolvedValue(null),
      })
    ).resolves.toBeNull()
    await expect(
      readResultById(`auto-${HEX}`, {
        cacheGet: vi.fn().mockRejectedValue(new Error('down')),
      })
    ).resolves.toBeNull()
    const cacheGet = vi.fn()
    await expect(readResultById('nope', { cacheGet })).resolves.toBeNull()
    expect(cacheGet).not.toHaveBeenCalled()
  })
})
