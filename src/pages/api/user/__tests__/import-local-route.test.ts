/**
 * Route tests for `POST /api/user/import-local`.
 *
 * @module pages/api/user/__tests__/import-local-route
 * @remarks Real validation, auth gate and error handling; only the service is mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createUserRouteCaller } from './route-caller'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const { importLocal } = vi.hoisted(() => ({ importLocal: vi.fn() }))
vi.mock('@user/services/import-local', () => ({
  importLocalService: { importLocal },
}))

const { POST } = await import('@/pages/api/user/import-local')
const call = createUserRouteCaller('/api/user/import-local')

const episode = (extra: Record<string, unknown> = {}) => ({
  animeId: 1,
  episodeNumber: 3,
  seconds: 120,
  duration: 1400,
  updatedAt: 1_700_000_000_000,
  ...extra,
})
const manga = (extra: Record<string, unknown> = {}) => ({
  mangaId: 13,
  source: 'mangadex',
  chapterId: '1234',
  chapterNumber: 12.5,
  page: 3,
  pageCount: 20,
  updatedAt: 1_700_000_000_000,
  ...extra,
})

beforeEach(() => {
  vi.clearAllMocks()
  importLocal.mockResolvedValue({ episodes: 1, manga: 1 })
})

describe('POST /api/user/import-local', () => {
  it('needs a session', async () => {
    const res = await call(POST, {
      method: 'POST',
      body: { episodes: [], manga: [] },
      locals: {},
    })
    expect(res.status).toBe(401)
    expect(importLocal).not.toHaveBeenCalled()
  })

  it('imports under the session user and answers the imported counts', async () => {
    const res = await call(POST, {
      method: 'POST',
      body: { episodes: [episode()], manga: [manga()] },
    })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(body.data).toEqual({ imported: { episodes: 1, manga: 1 } })
    expect(importLocal).toHaveBeenCalledWith('u1', {
      episodes: [expect.objectContaining({ animeId: 1, episodeNumber: 3 })],
      manga: [expect.objectContaining({ mangaId: 13 })],
    })
  })

  it('serves anonymous sessions too', async () => {
    const res = await call(POST, {
      method: 'POST',
      body: { episodes: [episode()], manga: [] },
      locals: { user: { id: 'a1', isAnonymous: true } },
    })
    expect(res.status).toBe(200)
    expect(importLocal).toHaveBeenCalledWith('a1', expect.anything())
  })

  it('defaults a missing array to empty', async () => {
    const res = await call(POST, { method: 'POST', body: {} })
    expect(res.status).toBe(200)
    expect(importLocal).toHaveBeenCalledWith('u1', { episodes: [], manga: [] })
  })

  it('accepts exactly 200 + 200 items', async () => {
    const res = await call(POST, {
      method: 'POST',
      body: {
        episodes: Array.from({ length: 200 }, (_, i) =>
          episode({ episodeNumber: i + 1 })
        ),
        manga: Array.from({ length: 200 }, (_, i) => manga({ mangaId: i + 1 })),
      },
    })
    expect(res.status).toBe(200)
  })

  it('rejects more than 200 episodes or 200 manga with 400', async () => {
    const tooManyEpisodes = await call(POST, {
      method: 'POST',
      body: { episodes: Array.from({ length: 201 }, () => episode()) },
    })
    const tooManyManga = await call(POST, {
      method: 'POST',
      body: { manga: Array.from({ length: 201 }, () => manga()) },
    })
    expect(tooManyEpisodes.status).toBe(400)
    expect(tooManyManga.status).toBe(400)
    expect(importLocal).not.toHaveBeenCalled()
  })

  it.each([
    ['negative seconds', { episodes: [episode({ seconds: -1 })] }],
    [
      'fractional episode number',
      { episodes: [episode({ episodeNumber: 1.5 })] },
    ],
    ['unknown episode key', { episodes: [episode({ userId: 'x' })] }],
    ['bad updatedAt', { episodes: [episode({ updatedAt: 'yesterday' })] }],
    ['manga page past pageCount', { manga: [manga({ page: 20 })] }],
    ['manga bad chapter id', { manga: [manga({ chapterId: '../x' })] }],
    ['manga unknown key', { manga: [manga({ userId: 'x' })] }],
  ])('rejects %s with 400', async (_name, body) => {
    const res = await call(POST, { method: 'POST', body })
    expect(res.status).toBe(400)
    expect(importLocal).not.toHaveBeenCalled()
  })

  it('accepts an ISO updatedAt and optional manga fields', async () => {
    const res = await call(POST, {
      method: 'POST',
      body: {
        episodes: [
          episode({
            updatedAt: '2024-05-01T10:00:00.000Z',
            duration: undefined,
          }),
        ],
        manga: [
          manga({
            source: undefined,
            chapterId: undefined,
            pageCount: undefined,
          }),
        ],
      },
    })
    expect(res.status).toBe(200)
  })
})
