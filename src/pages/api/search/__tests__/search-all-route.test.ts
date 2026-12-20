/**
 * Route tests for `GET /api/search/all`.
 *
 * @module pages/api/search/__tests__/search-all-route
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

const { search } = vi.hoisted(() => ({ search: vi.fn() }))
vi.mock('@search/services/catalog-search-all', () => ({
  catalogSearchAllService: { searchWithPlaylists: search },
}))

const { GET } = await import('@/pages/api/search/all')

const studio = {
  malId: 11,
  name: 'Madhouse',
  works: 381,
  established: 'Oct 1972',
  role: 'studio',
  imageUrl: '/media/studio/11/logo',
}

const call = (qs: string) =>
  GET({
    request: new Request(`http://localhost/api/search/all${qs}`),
    params: {},
    locals: {},
  } as never)

describe('GET /api/search/all', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    search.mockResolvedValue({
      value: [
        { type: 'anime', list: [], total: 0, error: true },
        { type: 'studios', list: [studio], total: 3, error: false },
        { type: 'playlists', list: [], total: 0, error: false },
      ],
      isStale: false,
    })
  })

  it('returns every catalog group with its total and error flag', async () => {
    const response = await call('?q=madhouse')

    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.data).toEqual([
      { type: 'anime', list: [], total: 0, error: true },
      { type: 'studios', list: [studio], total: 3, error: false },
      { type: 'playlists', list: [], total: 0, error: false },
    ])
    expect(body.meta).toEqual({ stale: false })
    expect(search).toHaveBeenCalledWith({ q: 'madhouse', limit: 2 })
  })

  it('accepts a custom limit', async () => {
    await call('?q=madhouse&limit=5')
    expect(search).toHaveBeenCalledWith({ q: 'madhouse', limit: 5 })
  })

  it.each([
    ['missing q', ''],
    ['blank q', '?q=%20%20'],
    ['limit above the cap', '?q=madhouse&limit=11'],
    ['1-char q', '?q=a'],
    ['2-char q', '?q=na'],
    ['NUL byte', '?q=%00'],
    ['embedded NUL byte', '?q=ab%00c'],
  ])('rejects %s with 400', async (_label, qs) => {
    const response = await call(qs)
    expect(response.status).toBe(400)
    expect(search).not.toHaveBeenCalled()
  })
})
