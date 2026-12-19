/**
 * Route tests for `/api/user/watch-progress` (GET, PUT).
 *
 * @module pages/api/user/__tests__/watch-progress-route
 * @remarks
 * Real validation, auth gate, error handling and response schemas; only the
 * watch-progress service is mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createUserRouteCaller } from './route-caller'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const { list, upsert } = vi.hoisted(() => ({ list: vi.fn(), upsert: vi.fn() }))
vi.mock('@user/services', () => ({
  watchProgressService: { list, upsert },
}))

const { GET, PUT } = await import('@/pages/api/user/watch-progress')
const call = createUserRouteCaller('/api/user/watch-progress')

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

beforeEach(() => {
  vi.clearAllMocks()
})

describe('GET /api/user/watch-progress', () => {
  it('returns private no-store progress rows and coerces optional animeId', async () => {
    list.mockResolvedValueOnce([entry]).mockResolvedValueOnce([])

    const unfiltered = await call(GET)
    expect(unfiltered.status).toBe(200)
    expect(unfiltered.headers.get('Cache-Control')).toBe('private, no-store')
    expect(await unfiltered.json()).toMatchObject({
      data: [entry],
      meta: { count: 1 },
    })
    expect(list).toHaveBeenNthCalledWith(1, 'u1', undefined)

    await call(GET, { query: '?animeId=7' })
    expect(list).toHaveBeenNthCalledWith(2, 'u1', 7)
  })

  it('rejects non-numeric animeId (400) and unauthenticated callers (401)', async () => {
    const badQuery = await call(GET, { query: '?animeId=abc' })
    const noSession = await call(GET, { locals: {} })

    expect(badQuery.status).toBe(400)
    expect(noSession.status).toBe(401)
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
