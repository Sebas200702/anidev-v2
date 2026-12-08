/**
 * Route tests for `/api/user/watch-progress` (GET, PUT).
 *
 * @module pages/api/user/__tests__/watch-progress-route
 * @remarks
 * Real validation, auth gate, error handling and response schemas; only the
 * watch-progress service is mocked.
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

const { list, upsert } = vi.hoisted(() => ({ list: vi.fn(), upsert: vi.fn() }))
vi.mock('@user/services', () => ({
  watchProgressService: { list, upsert },
}))

const { GET, PUT } = await import('../watch-progress')

type RouteFn = (ctx: unknown) => Promise<Response>

const entry = {
  animeId: 1,
  episodeId: 101,
  episodeNumber: 3,
  progressSeconds: 30,
  durationSeconds: 1400,
  completed: false,
  watchedAt: '2026-03-01T10:00:00.000Z',
  updatedAt: '2026-03-01T10:00:00.000Z',
}
const signedIn = { user: { id: 'u1' } }

const call = (
  route: unknown,
  { method = 'GET', query = '', body, locals = signedIn } = {} as {
    method?: string
    query?: string
    body?: unknown
    locals?: Record<string, unknown>
  }
) =>
  (route as RouteFn)({
    request: new Request(
      `http://localhost:4321/api/user/watch-progress${query}`,
      {
        method,
        headers: { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      }
    ),
    params: {},
    locals,
  })

beforeEach(() => {
  vi.clearAllMocks()
})

describe('GET /api/user/watch-progress', () => {
  it('lists the progress rows with a count and no-store caching', async () => {
    list.mockResolvedValue([entry])

    const res = await call(GET)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data).toEqual([entry])
    expect(body.meta.count).toBe(1)
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    expect(list).toHaveBeenCalledWith('u1', undefined)
  })

  it('coerces the animeId filter to a number', async () => {
    list.mockResolvedValue([])

    await call(GET, { query: '?animeId=7' })

    expect(list).toHaveBeenCalledWith('u1', 7)
  })

  it('rejects a non-numeric animeId with 400', async () => {
    const res = await call(GET, { query: '?animeId=abc' })

    expect(res.status).toBe(400)
    expect(list).not.toHaveBeenCalled()
  })

  it('answers 401 without a session', async () => {
    const res = await call(GET, { locals: {} })

    expect(res.status).toBe(401)
    expect(list).not.toHaveBeenCalled()
  })
})

describe('PUT /api/user/watch-progress', () => {
  const body = {
    animeId: 1,
    episodeId: 101,
    episodeNumber: 3,
    progressSeconds: 30,
    durationSeconds: 1400,
  }

  it('upserts the entry for the session user', async () => {
    upsert.mockResolvedValue(entry)

    const res = await call(PUT, { method: 'PUT', body })

    expect(res.status).toBe(200)
    expect((await res.json()).data).toEqual(entry)
    expect(upsert).toHaveBeenCalledWith('u1', body)
  })

  it('requires an episodeId', async () => {
    const { episodeId: _episodeId, ...withoutEpisode } = body

    const res = await call(PUT, { method: 'PUT', body: withoutEpisode })

    expect(res.status).toBe(400)
    expect(upsert).not.toHaveBeenCalled()
  })

  it('rejects negative progress', async () => {
    const res = await call(PUT, {
      method: 'PUT',
      body: { ...body, progressSeconds: -1 },
    })

    expect(res.status).toBe(400)
  })

  it('answers 401 without a session', async () => {
    const res = await call(PUT, { method: 'PUT', body, locals: {} })

    expect(res.status).toBe(401)
    expect(upsert).not.toHaveBeenCalled()
  })
})
