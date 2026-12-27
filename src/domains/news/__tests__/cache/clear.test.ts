import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearNewsArticle, readNewsGeneration } from '@news/cache/news'

const store = vi.hoisted(() => new Map<string, string>())
const redis = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }))
const warn = vi.hoisted(() => vi.fn())
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@lib/cache/cache-primitives', () => ({}))
vi.mock('@lib/cache/client', () => ({ redis }))
vi.mock('@utils/logger-util', () => ({ logger: { warn } }))

beforeEach(() => {
  vi.clearAllMocks()
  store.clear()
  redis.get.mockImplementation(async (key) => store.get(key) ?? null)
  redis.set.mockImplementation(async (key, value, mode) => {
    if (mode !== 'NX' || !store.has(key)) store.set(key, value)
  })
})

describe('news cache generation', () => {
  it('stays until an article changes', async () => {
    const first = await readNewsGeneration()
    expect(first).toBeTruthy()
    expect(await readNewsGeneration()).toBe(first)
    expect(await clearNewsArticle(12)).toBe(true)
    expect(await readNewsGeneration()).not.toBe(first)
  })

  it('reports a clear that failed', async () => {
    redis.set.mockRejectedValue(new Error('down'))
    expect(await clearNewsArticle(12)).toBe(false)
    expect(warn).toHaveBeenCalled()
  })

  it('is unknown when the cache is down', async () => {
    redis.get.mockRejectedValue(new Error('down'))
    expect(await readNewsGeneration()).toBeNull()
  })
})
