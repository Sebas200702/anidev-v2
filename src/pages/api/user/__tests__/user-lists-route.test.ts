/**
 * Route tests for `/api/user/lists` (GET, PUT, DELETE).
 *
 * @module pages/api/user/__tests__/user-lists-route
 * @remarks
 * Real validation, auth gate, error handling and response schemas; only the
 * list service is mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createUserRouteCaller } from './route-caller'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const { list, upsert, remove } = vi.hoisted(() => ({
  list: vi.fn(),
  upsert: vi.fn(),
  remove: vi.fn(),
}))
vi.mock('@user/services', () => ({
  userListService: { list, upsert, remove },
}))

const { GET, PUT, DELETE } = await import('@/pages/api/user/lists')
const call = createUserRouteCaller('/api/user/lists')

const entry = {
  animeId: 1,
  status: 'watching',
  isFavorite: true,
  score: 9,
  episodesWatched: 4,
  addedAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('GET /api/user/lists', () => {
  it('lists the session user entries with a count and no-store caching', async () => {
    list.mockResolvedValue([entry])

    const res = await call(GET)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data).toEqual([entry])
    expect(body.meta.count).toBe(1)
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    expect(list).toHaveBeenCalledWith('u1', {})
  })

  it('forwards the status filter', async () => {
    list.mockResolvedValue([])

    await call(GET, { query: '?status=completed' })

    expect(list).toHaveBeenCalledWith('u1', { status: 'completed' })
  })

  it('rejects an unknown status with 400', async () => {
    const res = await call(GET, { query: '?status=binging' })

    expect(res.status).toBe(400)
    expect(list).not.toHaveBeenCalled()
  })

  it('answers 401 without a session', async () => {
    const res = await call(GET, { locals: {} })

    expect(res.status).toBe(401)
    expect(list).not.toHaveBeenCalled()
  })
})

describe('PUT /api/user/lists', () => {
  it('upserts the entry forwarding only the provided fields', async () => {
    upsert.mockResolvedValue({ ...entry, status: 'plan_to_watch' })

    const res = await call(PUT, { method: 'PUT', body: { animeId: 1 } })

    expect(res.status).toBe(200)
    expect(upsert).toHaveBeenCalledWith('u1', { animeId: 1 })
    expect(upsert.mock.calls[0][1].episodesWatched).toBeUndefined()
  })

  it('forwards episodesWatched when provided', async () => {
    upsert.mockResolvedValue(entry)

    const res = await call(PUT, {
      method: 'PUT',
      body: { animeId: 1, episodesWatched: 3 },
    })

    expect(res.status).toBe(200)
    expect(upsert).toHaveBeenCalledWith('u1', {
      animeId: 1,
      episodesWatched: 3,
    })
  })

  it.each([-1, 1.5])('rejects episodesWatched %s with 400', async (value) => {
    const res = await call(PUT, {
      method: 'PUT',
      body: { animeId: 1, episodesWatched: value },
    })

    expect(res.status).toBe(400)
    expect(upsert).not.toHaveBeenCalled()
  })

  it('rejects a score outside 1-10', async () => {
    const res = await call(PUT, {
      method: 'PUT',
      body: { animeId: 1, score: 11 },
    })

    expect(res.status).toBe(400)
    expect(upsert).not.toHaveBeenCalled()
  })

  it('answers 401 without a session', async () => {
    const res = await call(PUT, {
      method: 'PUT',
      body: { animeId: 1 },
      locals: {},
    })

    expect(res.status).toBe(401)
    expect(upsert).not.toHaveBeenCalled()
  })
})

describe('DELETE /api/user/lists', () => {
  it('removes the entry and returns the delete envelope', async () => {
    remove.mockResolvedValue({ removed: true, entry })

    const res = await call(DELETE, { method: 'DELETE', body: { animeId: 1 } })

    expect(res.status).toBe(200)
    expect((await res.json()).data).toEqual({ removed: true, entry })
    expect(remove).toHaveBeenCalledWith('u1', 1)
  })

  it('rejects a non-positive animeId', async () => {
    const res = await call(DELETE, { method: 'DELETE', body: { animeId: 0 } })

    expect(res.status).toBe(400)
    expect(remove).not.toHaveBeenCalled()
  })

  it('answers 401 without a session', async () => {
    const res = await call(DELETE, {
      method: 'DELETE',
      body: { animeId: 1 },
      locals: {},
    })

    expect(res.status).toBe(401)
  })
})
