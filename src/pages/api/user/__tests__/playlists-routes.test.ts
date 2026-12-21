/**
 * Route tests for `/api/user/playlists*`.
 *
 * @module pages/api/user/__tests__/playlists-routes
 * @remarks
 * Real validation, auth gate, error handling and response schemas; only the
 * playlist service is mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const svc = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  getDetail: vi.fn(),
  update: vi.fn(),
  duplicate: vi.fn(),
  remove: vi.fn(),
  addTrack: vi.fn(),
  removeTrack: vi.fn(),
  reorder: vi.fn(),
}))
vi.mock('@user/services', () => ({ playlistService: svc }))

const collection = await import('@/pages/api/user/playlists/index')
const item = await import('@/pages/api/user/playlists/[playlistId]/index')
const tracks = await import(
  '@/pages/api/user/playlists/[playlistId]/tracks/index'
)
const duplicate = await import(
  '@/pages/api/user/playlists/[playlistId]/duplicate'
)
const track = await import(
  '@/pages/api/user/playlists/[playlistId]/tracks/[musicId]'
)
const { playlistNotFound, playlistTrackDuplicate, playlistLimitExceeded } =
  await import('@user/errors')

type Route = (ctx: unknown) => Promise<Response>
const call = (
  route: unknown,
  {
    method = 'GET',
    params = {},
    body,
    locals = { user: { id: 'u1' } },
  }: {
    method?: string
    params?: Record<string, string>
    body?: unknown
    locals?: Record<string, unknown>
  } = {}
) =>
  (route as Route)({
    request: new Request('http://localhost:4321/api/user/playlists', {
      method,
      headers: { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    params,
    locals,
  })

const summary = {
  id: 7,
  name: 'Openings',
  description: null,
  visibility: 'private',
  ownerKind: 'user',
  sourcePlaylistId: null,
  likeCount: 0,
  publishedAt: null,
  trackCount: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}
const card = {
  id: 9,
  title: 'Gurenge',
  type: 'opening',
  typeCode: 'OP',
  artists: [],
  coverUrl: '/c',
  audioUrl: '/a',
  streams: [],
  anime: null,
  isPlayable: true,
}

beforeEach(() => vi.resetAllMocks())

describe('GET /api/user/playlists', () => {
  it('lists own playlists, private no-store, with a count', async () => {
    svc.list.mockResolvedValue([summary])

    const res = await call(collection.GET)

    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    expect(await res.json()).toMatchObject({
      data: [summary],
      status: 200,
      meta: { count: 1 },
    })
    expect(svc.list).toHaveBeenCalledWith('u1')
  })

  it('rejects unauthenticated callers with 401', async () => {
    const res = await call(collection.GET, { locals: {} })
    expect(res.status).toBe(401)
    expect(svc.list).not.toHaveBeenCalled()
  })
})

describe('POST /api/user/playlists', () => {
  it('creates with a trimmed name and answers 201', async () => {
    svc.create.mockResolvedValue(summary)

    const res = await call(collection.POST, {
      method: 'POST',
      body: { name: '  Openings  ' },
    })

    expect(res.status).toBe(201)
    expect((await res.json()).data).toEqual(summary)
    expect(svc.create).toHaveBeenCalledWith('u1', 'Openings')
  })

  it.each([
    ['empty name', { name: '' }],
    ['blank name', { name: '   ' }],
    ['101-char name', { name: 'a'.repeat(101) }],
    ['unknown key', { name: 'ok', extra: 1 }],
    ['missing body', undefined],
  ])('rejects %s with 400', async (_, body) => {
    const res = await call(collection.POST, { method: 'POST', body })
    expect(res.status).toBe(400)
    expect(svc.create).not.toHaveBeenCalled()
  })

  it('rejects unauthenticated callers with 401', async () => {
    const res = await call(collection.POST, {
      method: 'POST',
      body: { name: 'x' },
      locals: {},
    })
    expect(res.status).toBe(401)
  })

  it('answers 409 PLAYLIST_LIMIT_EXCEEDED at the cap', async () => {
    svc.create.mockRejectedValue(playlistLimitExceeded('playlists', 200))

    const res = await call(collection.POST, {
      method: 'POST',
      body: { name: 'x' },
    })

    expect(res.status).toBe(409)
    expect((await res.json()).code).toBe('PLAYLIST_LIMIT_EXCEEDED')
  })
})

describe('/api/user/playlists/:playlistId', () => {
  const params = { playlistId: '7' }

  it('GET returns the playlist with ordered track cards', async () => {
    svc.getDetail.mockResolvedValue({
      ...summary,
      trackCount: 1,
      tracks: [card],
    })

    const res = await call(item.GET, { params })

    expect(res.status).toBe(200)
    expect((await res.json()).data.tracks).toEqual([card])
    expect(svc.getDetail).toHaveBeenCalledWith('u1', 7)
  })

  it('GET answers 404 for a foreign playlist and 400 for a bad id', async () => {
    svc.getDetail.mockRejectedValue(playlistNotFound(7))

    const foreign = await call(item.GET, { params })
    const badId = await call(item.GET, { params: { playlistId: 'abc' } })

    expect(foreign.status).toBe(404)
    expect((await foreign.json()).code).toBe('PLAYLIST_NOT_FOUND')
    expect(badId.status).toBe(400)
  })

  it('GET answers 401 when unauthenticated', async () => {
    expect((await call(item.GET, { params, locals: {} })).status).toBe(401)
  })

  it('PATCH renames (200) and validates the name (400)', async () => {
    svc.update.mockResolvedValue({ ...summary, name: 'New' })

    const ok = await call(item.PATCH, {
      method: 'PATCH',
      params,
      body: { name: 'New' },
    })
    const bad = await call(item.PATCH, {
      method: 'PATCH',
      params,
      body: { name: '' },
    })

    expect(ok.status).toBe(200)
    expect(svc.update).toHaveBeenCalledWith('u1', 7, { name: 'New' })
    expect(bad.status).toBe(400)
  })

  it('PATCH accepts visibility and description, rejects empty or invalid bodies', async () => {
    svc.update.mockResolvedValue({ ...summary, visibility: 'published' })

    const ok = await call(item.PATCH, {
      method: 'PATCH',
      params,
      body: { visibility: 'unlisted', description: 'Best OPs' },
    })
    expect(ok.status).toBe(200)
    expect(svc.update).toHaveBeenCalledWith('u1', 7, {
      visibility: 'unlisted',
      description: 'Best OPs',
    })

    for (const body of [
      {},
      { visibility: 'public' },
      { description: 'a'.repeat(501) },
    ]) {
      const bad = await call(item.PATCH, { method: 'PATCH', params, body })
      expect(bad.status).toBe(400)
    }
  })

  it('PATCH answers 404 for a foreign playlist', async () => {
    svc.update.mockRejectedValue(playlistNotFound(7))
    const res = await call(item.PATCH, {
      method: 'PATCH',
      params,
      body: { name: 'x' },
    })
    expect(res.status).toBe(404)
  })

  it('DELETE answers an empty 204', async () => {
    svc.remove.mockResolvedValue(undefined)

    const res = await call(item.DELETE, { method: 'DELETE', params })

    expect(res.status).toBe(204)
    expect(await res.text()).toBe('')
    expect(svc.remove).toHaveBeenCalledWith('u1', 7)
  })

  it('DELETE errors are never cacheable, even for anonymous callers', async () => {
    const anon = await call(item.DELETE, {
      method: 'DELETE',
      params,
      locals: {},
    })

    expect(anon.status).toBe(401)
    expect(anon.headers.get('Cache-Control')).toBe('private, no-store')
  })

  it('DELETE answers 404 for a foreign playlist and 401 when unauthenticated', async () => {
    svc.remove.mockRejectedValue(playlistNotFound(7))

    const foreign = await call(item.DELETE, { method: 'DELETE', params })
    const anon = await call(item.DELETE, {
      method: 'DELETE',
      params,
      locals: {},
    })

    expect(foreign.status).toBe(404)
    expect(anon.status).toBe(401)
  })
})

describe('/api/user/playlists/:playlistId/tracks', () => {
  const params = { playlistId: '7' }

  it('POST appends a track and answers 201', async () => {
    svc.addTrack.mockResolvedValue({ playlistId: 7, musicId: 9, position: 0 })

    const res = await call(tracks.POST, {
      method: 'POST',
      params,
      body: { musicId: 9 },
    })

    expect(res.status).toBe(201)
    expect((await res.json()).data).toEqual({
      playlistId: 7,
      musicId: 9,
      position: 0,
    })
    expect(svc.addTrack).toHaveBeenCalledWith('u1', 7, 9)
  })

  it('POST answers 409 on a duplicate, 400 on a bad body', async () => {
    svc.addTrack.mockRejectedValue(playlistTrackDuplicate(7, 9))

    const dup = await call(tracks.POST, {
      method: 'POST',
      params,
      body: { musicId: 9 },
    })
    const bad = await call(tracks.POST, {
      method: 'POST',
      params,
      body: { musicId: 'x' },
    })

    expect(dup.status).toBe(409)
    expect((await dup.json()).code).toBe('PLAYLIST_TRACK_DUPLICATE')
    expect(bad.status).toBe(400)
  })

  it('PUT reorders and answers 200', async () => {
    svc.reorder.mockResolvedValue({ playlistId: 7, musicIds: [2, 1] })

    const res = await call(tracks.PUT, {
      method: 'PUT',
      params,
      body: { musicIds: [2, 1] },
    })

    expect(res.status).toBe(200)
    expect(svc.reorder).toHaveBeenCalledWith('u1', 7, [2, 1])
  })

  it('PUT answers 400 for a non-permutation and for a malformed body', async () => {
    const { playlistReorderInvalid } = await import('@user/errors')
    svc.reorder.mockRejectedValue(playlistReorderInvalid(7))

    const invalid = await call(tracks.PUT, {
      method: 'PUT',
      params,
      body: { musicIds: [1] },
    })
    const malformed = await call(tracks.PUT, {
      method: 'PUT',
      params,
      body: { musicIds: 'nope' },
    })

    expect(invalid.status).toBe(400)
    expect((await invalid.json()).code).toBe('PLAYLIST_REORDER_INVALID')
    expect(malformed.status).toBe(400)
  })
})

describe('DELETE /api/user/playlists/:playlistId/tracks/:musicId', () => {
  const params = { playlistId: '7', musicId: '9' }

  it('removes the track with an empty 204', async () => {
    svc.removeTrack.mockResolvedValue(undefined)

    const res = await call(track.DELETE, { method: 'DELETE', params })

    expect(res.status).toBe(204)
    expect(svc.removeTrack).toHaveBeenCalledWith('u1', 7, 9)
  })

  it('answers 401 unauthenticated and 400 for a bad music id', async () => {
    const anon = await call(track.DELETE, {
      method: 'DELETE',
      params,
      locals: {},
    })
    const bad = await call(track.DELETE, {
      method: 'DELETE',
      params: { playlistId: '7', musicId: '0' },
    })

    expect(anon.status).toBe(401)
    expect(bad.status).toBe(400)
  })
})

describe('POST /api/user/playlists/:playlistId/duplicate', () => {
  const params = { playlistId: '3' }
  const copy = { ...summary, id: 8, sourcePlaylistId: 3 }
  const duplicateRaw = (raw: string) =>
    (duplicate.POST as Route)({
      request: new Request('http://localhost:4321/api/user/playlists/3', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: raw,
      }),
      params,
      locals: { user: { id: 'u1' } },
    })

  it('saves a copy and answers 201 (name optional)', async () => {
    svc.duplicate.mockResolvedValue(copy)

    const bare = await call(duplicate.POST, { method: 'POST', params })
    const named = await call(duplicate.POST, {
      method: 'POST',
      params,
      body: { name: 'Mine' },
    })

    expect(bare.status).toBe(201)
    expect((await bare.json()).data).toEqual(copy)
    expect(svc.duplicate).toHaveBeenNthCalledWith(1, 'u1', 3, undefined)
    expect(named.status).toBe(201)
    expect(svc.duplicate).toHaveBeenNthCalledWith(2, 'u1', 3, 'Mine')
  })

  it.each([
    ['an empty object', '{}', undefined],
    ['a JSON null', 'null', undefined],
    ['a name', '{"name":"Mine"}', 'Mine'],
  ])('accepts %s as the body', async (_, raw, name) => {
    svc.duplicate.mockResolvedValue(copy)

    const res = await duplicateRaw(raw)

    expect(res.status).toBe(201)
    expect(svc.duplicate).toHaveBeenCalledWith('u1', 3, name)
  })

  it.each([
    ['an array', '[]'],
    ['a string', '"Mine"'],
    ['a blank name', '{"name":"   "}'],
    ['a null name', '{"name":null}'],
    ['an unknown key', '{"name":"a","x":1}'],
    ['malformed JSON', '{"name"'],
  ])('rejects %s with 400 and never copies', async (_, raw) => {
    const res = await duplicateRaw(raw)

    expect(res.status).toBe(400)
    expect(svc.duplicate).not.toHaveBeenCalled()
  })

  it('answers 404 for a foreign private source and 409 at the cap', async () => {
    svc.duplicate.mockRejectedValueOnce(playlistNotFound(3))
    svc.duplicate.mockRejectedValueOnce(playlistLimitExceeded('playlists', 200))

    expect(
      (await call(duplicate.POST, { method: 'POST', params })).status
    ).toBe(404)
    expect(
      (await call(duplicate.POST, { method: 'POST', params })).status
    ).toBe(409)
  })

  it('answers 401 unauthenticated and 400 for an invalid name', async () => {
    const anon = await call(duplicate.POST, {
      method: 'POST',
      params,
      locals: {},
    })
    const bad = await call(duplicate.POST, {
      method: 'POST',
      params,
      body: { name: '' },
    })
    expect(anon.status).toBe(401)
    expect(bad.status).toBe(400)
  })
})
