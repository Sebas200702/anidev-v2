/**
 * Route tests for `/api/user/continue`.
 *
 * @module pages/api/user/__tests__/continue-route
 * @remarks Real validation, auth gate, error handling and response schema; only the service is mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createUserRouteCaller } from './route-caller'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const { list, dismissed, dismiss } = vi.hoisted(() => ({
  list: vi.fn(),
  dismissed: vi.fn(),
  dismiss: vi.fn(),
}))
vi.mock('@user/services/continue', () => ({
  continueService: { list, dismissed, dismiss },
}))

const { GET, DELETE } = await import('@/pages/api/user/continue')
const call = createUserRouteCaller('/api/user/continue')

const anime = {
  kind: 'anime',
  animeId: 20,
  title: 'Naruto',
  posterUrl: '/media/anime/20/poster/large',
  episodeId: 9,
  episodeNumber: 2,
  episodeTitle: null,
  thumbnailUrl: '/media/episode/9/thumbnail',
  progressSeconds: 10,
  durationSeconds: null,
  href: '/anime/20/episode/2',
  updatedAt: '2026-12-01T00:00:00.000Z',
}
const manga = {
  kind: 'manga',
  mangaId: 13,
  title: 'One Piece',
  coverUrl: '/media/manga/13/cover/large',
  source: 'mangadex',
  chapterId: '5',
  chapterNumber: null,
  page: 1,
  pageCount: 9,
  pageImageUrl: '/api/manga/13/page-thumb?source=mangadex&chapter=5&page=1',
  href: '/manga/13/chapter/5',
  updatedAt: '2026-12-02T00:00:00.000Z',
}

beforeEach(() => {
  vi.clearAllMocks()
  dismissed.mockResolvedValue([])
})

describe('GET /api/user/continue', () => {
  it('needs a session', async () => {
    expect((await call(GET, { locals: {} })).status).toBe(401)
    expect(list).not.toHaveBeenCalled()
  })

  it('lists the items of the session user, never cached', async () => {
    list.mockResolvedValue([manga, anime])
    const response = await call(GET)
    expect(response.status).toBe(200)
    expect(list).toHaveBeenCalledWith('u1')
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect((await response.json()).data).toEqual([manga, anime])
  })

  it('answers an empty list', async () => {
    list.mockResolvedValue([])
    expect((await (await call(GET)).json()).data).toEqual([])
  })

  it('maps a service failure to its error response', async () => {
    list.mockRejectedValue(new Error('boom'))
    expect((await call(GET)).status).toBe(500)
  })
})

describe('DELETE /api/user/continue', () => {
  const remove = createUserRouteCaller('/api/user/continue?kind=manga&id=13')

  it('needs a session', async () => {
    expect((await remove(DELETE, { locals: {} })).status).toBe(401)
    expect(dismiss).not.toHaveBeenCalled()
  })

  it('removes the title for the session user', async () => {
    const response = await remove(DELETE)
    expect(response.status).toBe(200)
    expect(dismiss).toHaveBeenCalledWith('u1', 'manga', 13)
  })

  it('rejects an unknown kind', async () => {
    const bad = createUserRouteCaller('/api/user/continue?kind=music&id=1')
    expect((await bad(DELETE)).status).toBe(400)
    expect(dismiss).not.toHaveBeenCalled()
  })
})
