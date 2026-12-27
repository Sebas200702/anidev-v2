import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearNewsArticle } from '@news/cache/news'

const redis = vi.hoisted(() => ({ scan: vi.fn(), unlink: vi.fn() }))
const warn = vi.hoisted(() => vi.fn())
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@lib/cache/cache-primitives', () => ({}))
vi.mock('@lib/cache/client', () => ({ redis }))
vi.mock('@utils/logger-util', () => ({ logger: { warn } }))

const patterns = () => redis.scan.mock.calls.map((call) => call[2])

beforeEach(() => {
  vi.clearAllMocks()
  redis.scan.mockResolvedValue(['0', []])
})

describe('clearNewsArticle', () => {
  it('clears that article and the news lists only', async () => {
    await clearNewsArticle(12)
    expect(patterns()).toEqual(['news:article:v1:12|*', 'news:list:v1:*'])
  })

  it('unlinks every match across scan pages', async () => {
    redis.scan
      .mockResolvedValueOnce(['4', ['a']])
      .mockResolvedValueOnce(['0', ['b']])
    await clearNewsArticle(12)
    expect(redis.unlink.mock.calls).toEqual([['a'], ['b']])
  })

  it('only warns when the cache is down', async () => {
    redis.scan.mockRejectedValue(new Error('down'))
    await expect(clearNewsArticle(12)).resolves.toBeUndefined()
    expect(warn).toHaveBeenCalled()
  })
})
