/**
 * Route tests for the public playlist API (`/api/playlists*`).
 *
 * @module pages/api/__tests__/playlists-public-routes
 * @remarks
 * Real validation, auth gate, error handling and response schemas; only the
 * playlist service is mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const svc = vi.hoisted(() => ({
  getReadable: vi.fn(),
  searchPublished: vi.fn(),
  like: vi.fn(),
  unlike: vi.fn(),
}))
vi.mock('@user/services', () => ({ playlistService: svc }))

const collection = await import('@/pages/api/playlists/index')
const item = await import('@/pages/api/playlists/[playlistId]/index')
const like = await import('@/pages/api/playlists/[playlistId]/like')
const { playlistNotFound } = await import('@user/errors')

type Route = (ctx: unknown) => Promise<Response>
const call = (
  route: unknown,
  {
    method = 'GET',
    params = {},
    search = '',
    locals = {},
  }: {
    method?: string
    params?: Record<string, string>
    search?: string
    locals?: Record<string, unknown>
  } = {}
) =>
  (route as Route)({
    request: new Request(`http://localhost:4321/api/playlists${search}`, {
      method,
    }),
    params,
    locals,
  })

const summary = {
  id: 7,
  name: 'Openings',
  description: null,
  visibility: 'published',
  ownerKind: 'user',
  sourcePlaylistId: null,
  likeCount: 2,
  publishedAt: '2026-01-01T00:00:00.000Z',
  trackCount: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

beforeEach(() => vi.resetAllMocks())

describe('GET /api/playlists', () => {
  it('lists published playlists for anonymous callers with paging meta', async () => {
    svc.searchPublished.mockResolvedValue({
      items: [summary],
      page: 2,
      pageSize: 20,
    })

    const res = await call(collection.GET, { search: '?q=op&page=2' })

    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({
      data: [summary],
      meta: { count: 1, page: 2, pageSize: 20 },
    })
    expect(svc.searchPublished).toHaveBeenCalledWith({ q: 'op', page: 2 })
  })

  it('defaults to page 1 without a query and rejects bad paging', async () => {
    svc.searchPublished.mockResolvedValue({ items: [], page: 1, pageSize: 20 })

    expect((await call(collection.GET)).status).toBe(200)
    expect(svc.searchPublished).toHaveBeenCalledWith({
      q: undefined,
      page: 1,
    })
    expect((await call(collection.GET, { search: '?page=0' })).status).toBe(400)
    expect(
      (await call(collection.GET, { search: `?q=${'a'.repeat(101)}` })).status
    ).toBe(400)
  })
})

describe('GET /api/playlists/:playlistId', () => {
  const params = { playlistId: '7' }

  it.each(['published', 'unlisted'] as const)(
    'serves a %s playlist to anonymous callers without any shared caching',
    async (visibility) => {
      svc.getReadable.mockResolvedValue({ ...summary, visibility, tracks: [] })

      const res = await call(item.GET, { params })

      expect(res.status).toBe(200)
      // Visibility is owner-mutable: a playlist turned private must vanish at once.
      expect(res.headers.get('Cache-Control')).toBe('private, no-store')
      expect(svc.getReadable).toHaveBeenCalledWith(undefined, 7)
    }
  )

  it('passes the viewer and never caches a private playlist', async () => {
    svc.getReadable.mockResolvedValue({
      ...summary,
      visibility: 'private',
      tracks: [],
    })

    const res = await call(item.GET, {
      params,
      locals: { user: { id: 'u1' } },
    })

    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    expect(svc.getReadable).toHaveBeenCalledWith('u1', 7)
  })

  it('answers 404 for a hidden playlist and 400 for a bad id', async () => {
    svc.getReadable.mockRejectedValue(playlistNotFound(7))

    expect((await call(item.GET, { params })).status).toBe(404)
    expect((await call(item.GET, { params: { playlistId: 'x' } })).status).toBe(
      400
    )
  })
})

describe('PUT/DELETE /api/playlists/:playlistId/like', () => {
  const params = { playlistId: '7' }
  const locals = { user: { id: 'u1' } }

  it('likes and unlikes for a session, no-store', async () => {
    svc.like.mockResolvedValue({ playlistId: 7, liked: true, likeCount: 3 })
    svc.unlike.mockResolvedValue({ playlistId: 7, liked: false, likeCount: 2 })

    const liked = await call(like.PUT, { method: 'PUT', params, locals })
    const unliked = await call(like.DELETE, {
      method: 'DELETE',
      params,
      locals,
    })

    expect(liked.status).toBe(200)
    expect(liked.headers.get('Cache-Control')).toBe('private, no-store')
    expect((await liked.json()).data).toEqual({
      playlistId: 7,
      liked: true,
      likeCount: 3,
    })
    expect((await unliked.json()).data.liked).toBe(false)
    expect(svc.like).toHaveBeenCalledWith('u1', 7)
    expect(svc.unlike).toHaveBeenCalledWith('u1', 7)
  })

  it('requires a session: 401 without calling the service', async () => {
    const put = await call(like.PUT, { method: 'PUT', params })
    const del = await call(like.DELETE, { method: 'DELETE', params })

    expect(put.status).toBe(401)
    expect(del.status).toBe(401)
    expect(svc.like).not.toHaveBeenCalled()
    expect(svc.unlike).not.toHaveBeenCalled()
  })

  it('answers 404 for a private playlist and 400 for a bad id', async () => {
    svc.like.mockRejectedValue(playlistNotFound(7))

    expect(
      (await call(like.PUT, { method: 'PUT', params, locals })).status
    ).toBe(404)
    expect(
      (
        await call(like.PUT, {
          method: 'PUT',
          params: { playlistId: '0' },
          locals,
        })
      ).status
    ).toBe(400)
  })
})
