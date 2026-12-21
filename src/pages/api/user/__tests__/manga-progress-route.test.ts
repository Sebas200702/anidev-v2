/**
 * Route tests for `PUT /api/user/manga-progress`.
 *
 * @module pages/api/user/__tests__/manga-progress-route
 * @remarks Real validation, auth gate and error handling; only the service is mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createUserRouteCaller } from './route-caller'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const { save } = vi.hoisted(() => ({ save: vi.fn() }))
vi.mock('@user/services/manga-progress', () => ({
  mangaProgressService: { save },
}))

const { PUT, POST } = await import('@/pages/api/user/manga-progress')
const call = createUserRouteCaller('/api/user/manga-progress')

const body = (extra: Record<string, unknown> = {}) => ({
  mangaId: 13,
  source: 'mangadex',
  chapterId: '1234',
  chapterNumber: 12.5,
  page: 3,
  pageCount: 20,
  ...extra,
})

beforeEach(() => vi.clearAllMocks())

describe('PUT /api/user/manga-progress', () => {
  it('needs a session', async () => {
    const response = await call(PUT, {
      method: 'PUT',
      body: body(),
      locals: {},
    })
    expect(response.status).toBe(401)
    expect(save).not.toHaveBeenCalled()
  })

  it('saves under the session user and answers 204 without a body', async () => {
    save.mockResolvedValue(undefined)
    const response = await call(PUT, { method: 'PUT', body: body() })
    expect(response.status).toBe(204)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.text()).toBe('')
    expect(save).toHaveBeenCalledWith('u1', body())
  })

  it('accepts a null chapter number and serves the beacon POST too', async () => {
    save.mockResolvedValue(undefined)
    const response = await call(POST, {
      method: 'POST',
      body: body({ chapterNumber: null }),
    })
    expect(response.status).toBe(204)
  })

  it('accepts the contract chapter ids and an unknown page count', async () => {
    save.mockResolvedValue(undefined)
    for (const input of [
      body({ chapterId: 'n12.5' }),
      body({ chapterId: '1234' }),
      body({ page: 5, pageCount: 0 }),
      body({ page: 19, pageCount: 20 }),
    ]) {
      expect((await call(PUT, { method: 'PUT', body: input })).status).toBe(204)
    }
  })

  it('refuses invalid bodies and a body-supplied user', async () => {
    for (const bad of [
      body({ mangaId: 0 }),
      body({ mangaId: 'x' }),
      body({ page: -1 }),
      body({ pageCount: 1.5 }),
      body({ source: '' }),
      body({ chapterId: '' }),
      body({ chapterId: '../x' }),
      body({ chapterId: '1?a=b' }),
      body({ page: 20, pageCount: 20 }),
      body({ page: 25, pageCount: 20 }),
      body({ userId: 'u2' }),
      {},
    ]) {
      expect((await call(PUT, { method: 'PUT', body: bad })).status).toBe(400)
    }
    expect(save).not.toHaveBeenCalled()
  })

  it('maps a service failure to its error response', async () => {
    const { mangaNotFound } = await import(
      '@manga/errors/manga-not-found-error'
    )
    save.mockRejectedValue(mangaNotFound(13))
    const response = await call(PUT, { method: 'PUT', body: body() })
    expect(response.status).toBe(404)
  })
})
