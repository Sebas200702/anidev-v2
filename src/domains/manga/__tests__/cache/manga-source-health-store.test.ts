/**
 * Manga source health: failure counters per chapter and provider in Redis.
 *
 * @module domains/manga/__tests__/cache/manga-source-health-store
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent', REDIS_URL: 'redis://x' },
}))

const redis = vi.hoisted(() => ({
  incr: vi.fn(),
  expire: vi.fn(),
  mget: vi.fn(),
}))
vi.mock('@lib/cache/client', () => ({ redis }))

const {
  MANGA_SOURCE_FAILURE_TTL_SECONDS,
  getFailedMangaProviders,
  recordMangaSourceFailure,
} = await import('@manga/cache/manga-source-health')

beforeEach(() => vi.resetAllMocks())

describe('recordMangaSourceFailure', () => {
  it('counts the failure and sets the TTL only on the first one', async () => {
    await recordMangaSourceFailure(7, 'mangadex')
    expect(redis.incr).toHaveBeenCalledWith('manga-src-fail:7:mangadex')
    expect(redis.expire).toHaveBeenCalledWith(
      'manga-src-fail:7:mangadex',
      MANGA_SOURCE_FAILURE_TTL_SECONDS,
      'NX'
    )
  })

  it('never throws when Redis is down', async () => {
    redis.incr.mockRejectedValue(new Error('down'))
    await expect(recordMangaSourceFailure(7, 'x')).resolves.toBeUndefined()
    expect(redis.expire).not.toHaveBeenCalled()
  })
})

describe('getFailedMangaProviders', () => {
  it('skips Redis without providers', async () => {
    await expect(getFailedMangaProviders(7, [])).resolves.toEqual(new Set())
    expect(redis.mget).not.toHaveBeenCalled()
  })

  it('returns the providers with a counter', async () => {
    redis.mget.mockResolvedValue([null, '2', '1'])
    const failed = await getFailedMangaProviders(7, ['a', 'b', 'c'])
    expect(redis.mget).toHaveBeenCalledWith([
      'manga-src-fail:7:a',
      'manga-src-fail:7:b',
      'manga-src-fail:7:c',
    ])
    expect(failed).toEqual(new Set(['b', 'c']))
  })

  it('treats every provider as healthy when Redis fails', async () => {
    redis.mget.mockRejectedValue(new Error('down'))
    await expect(getFailedMangaProviders(7, ['a'])).resolves.toEqual(new Set())
  })
})
