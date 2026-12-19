/**
 * Route tests for `GET /api/search/trending`.
 *
 * @module pages/api/search/__tests__/search-trending-route
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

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

const { list } = vi.hoisted(() => ({ list: vi.fn() }))
vi.mock('@search/services/search-trending', () => ({
  searchTrendingService: { list },
}))

const { GET } = await import('@/pages/api/search/trending')

const frieren = {
  type: 'anime',
  query: 'frieren',
  href: '/search/anime/q-frieren',
}

const call = (qs = '') =>
  GET({
    request: new Request(`http://localhost/api/search/trending${qs}`),
    params: {},
    locals: {},
  } as never)

describe('GET /api/search/trending', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    list.mockResolvedValue({ value: [frieren], isStale: false })
  })

  it('returns the trending searches with the default limit', async () => {
    const response = await call()

    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.data).toEqual([frieren])
    expect(body.meta).toEqual({ stale: false })
    expect(list).toHaveBeenCalledWith(8)
  })

  it('accepts a custom limit', async () => {
    await call('?limit=4')
    expect(list).toHaveBeenCalledWith(4)
  })

  it('rejects an out-of-range limit', async () => {
    const response = await call('?limit=99')
    expect(response.status).toBe(400)
    expect(list).not.toHaveBeenCalled()
  })
})
