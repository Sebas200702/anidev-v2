/**
 * Route tests for `/api/user/lists` and `/api/user/watch-progress`.
 *
 * @module pages/api/user/__tests__/lists-watch-progress-routes
 * @remarks Services are mocked; these cover route composition and envelopes.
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

const { removeMock, upsertProgressMock } = vi.hoisted(() => ({
  removeMock: vi.fn(),
  upsertProgressMock: vi.fn(),
}))
vi.mock('@user/services', () => ({
  userListService: { list: vi.fn(), upsert: vi.fn(), remove: removeMock },
  watchProgressService: { list: vi.fn(), upsert: upsertProgressMock },
}))

const lists = await import('@/pages/api/user/lists')
const progress = await import('@/pages/api/user/watch-progress')

type Handler = (ctx: unknown) => Promise<Response>
const call = (handler: unknown, method: string, body: unknown) =>
  (handler as Handler)({
    request: new Request('http://localhost:4321/api/user/x', {
      method,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    locals: { user: { id: 'user-1' } },
  })

const apiEntry = {
  animeId: 1,
  episodeId: 2,
  episodeNumber: 3,
  progressSeconds: 10,
  durationSeconds: null,
  completed: false,
  watchedAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

beforeEach(() => vi.clearAllMocks())

describe('DELETE /api/user/lists', () => {
  it('answers 200 { removed: false } when the row does not exist', async () => {
    removeMock.mockResolvedValue({ removed: false, entry: null })
    const response = await call(lists.DELETE, 'DELETE', { animeId: 1 })
    expect(response.status).toBe(200)
    expect((await response.json()).data).toEqual({
      removed: false,
      entry: null,
    })
  })
})

describe('watch-progress sendBeacon', () => {
  it('exports POST as the same handler as PUT', async () => {
    expect(progress.POST).toBe(progress.PUT)
    upsertProgressMock.mockResolvedValue(apiEntry)
    const response = await call(progress.POST, 'POST', {
      animeId: 1,
      episodeId: 2,
      progressSeconds: 10,
    })
    expect(response.status).toBe(200)
    expect(upsertProgressMock).toHaveBeenCalledWith('user-1', {
      animeId: 1,
      episodeId: 2,
      progressSeconds: 10,
    })
  })
})
