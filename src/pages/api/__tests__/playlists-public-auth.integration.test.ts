/**
 * Auth matrix of the public playlist API against a real Postgres.
 *
 * @module pages/api/__tests__/playlists-public-auth.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`); needs migrations through 0024 applied. Real
 * service, repository and routes; users and playlists are created and cleaned
 * up by the test (cascade).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS

type Route = (ctx: unknown) => Promise<Response>
const call = (
  route: unknown,
  {
    method = 'GET',
    params = {},
    search = '',
    userId,
  }: {
    method?: string
    params?: Record<string, string>
    search?: string
    userId?: string
  } = {}
) =>
  (route as Route)({
    request: new Request(`http://localhost:4321/api/playlists${search}`, {
      method,
    }),
    params,
    locals: userId ? { user: { id: userId } } : {},
  })

describe.skipIf(!enabled)('public playlist API (real database)', () => {
  const stamp = Date.now()
  const owner = `pl-auth-owner-${stamp}`
  const viewer = `pl-auth-viewer-${stamp}`
  let collection: typeof import('@/pages/api/playlists/index')
  let item: typeof import('@/pages/api/playlists/[playlistId]/index')
  let like: typeof import('@/pages/api/playlists/[playlistId]/like')
  let ownerList: typeof import('@/pages/api/user/playlists/index')
  let db: (typeof import('@db/client'))['db']
  let ids: { private: number; unlisted: number; published: number }
  const tag = `zq${stamp}`
  const named: number[] = []

  beforeAll(async () => {
    await import('dotenv/config')
    db = (await import('@db/client')).db
    const { user } = await import('@db/schemas/auth-schema')
    const repo = (await import('@user/repositories/playlist'))
      .playlistRepository
    collection = await import('@/pages/api/playlists/index')
    item = await import('@/pages/api/playlists/[playlistId]/index')
    like = await import('@/pages/api/playlists/[playlistId]/like')
    ownerList = await import('@/pages/api/user/playlists/index')
    for (const id of [owner, viewer])
      await db.insert(user).values({
        id,
        name: id,
        email: `${id}@example.test`,
        emailVerified: false,
      })

    const mk = async (
      name: string,
      visibility: 'private' | 'unlisted' | 'published'
    ) => {
      const row = await repo.create(owner, name)
      if (visibility !== 'private') await repo.update(row.id, { visibility })
      return row.id
    }
    ids = {
      private: await mk(`${tag} private`, 'private'),
      unlisted: await mk(`${tag} unlisted`, 'unlisted'),
      published: await mk(`${tag} published`, 'published'),
    }
    for (const name of [`${tag}a%b`, `${tag}axb`, `${tag}a_b`])
      named.push(await mk(name, 'published'))
  })

  afterAll(async () => {
    if (!db) return
    const { inArray } = await import('drizzle-orm')
    const { user } = await import('@db/schemas/auth-schema')
    await db.delete(user).where(inArray(user.id, [owner, viewer]))
  })

  const read = (id: number, userId?: string) =>
    call(item.GET, { params: { playlistId: String(id) }, userId })

  it('reads: private only for its owner, unlisted and published for anyone', async () => {
    expect((await read(ids.private)).status).toBe(404)
    expect((await read(ids.private, viewer)).status).toBe(404)
    const own = await read(ids.private, owner)
    expect(own.status).toBe(200)
    expect(own.headers.get('Cache-Control')).toBe('private, no-store')

    for (const id of [ids.unlisted, ids.published]) {
      for (const userId of [undefined, viewer, owner]) {
        const res = await read(id, userId)
        expect([id, userId, res.status]).toEqual([id, userId, 200])
        expect(res.headers.get('Cache-Control')).toBe('private, no-store')
      }
    }
  })

  it('likes: 401 for anonymous, 404 on private, idempotent on shared', async () => {
    const put = (id: number, userId?: string) =>
      call(like.PUT, {
        method: 'PUT',
        params: { playlistId: String(id) },
        userId,
      })
    const del = (id: number, userId?: string) =>
      call(like.DELETE, {
        method: 'DELETE',
        params: { playlistId: String(id) },
        userId,
      })

    for (const id of Object.values(ids)) {
      expect((await put(id)).status).toBe(401)
      expect((await del(id)).status).toBe(401)
    }
    expect((await put(ids.private, viewer)).status).toBe(404)
    expect((await put(ids.private, owner)).status).toBe(404)

    for (const id of [ids.unlisted, ids.published]) {
      const first = await (await put(id, viewer)).json()
      const again = await (await put(id, viewer)).json()
      expect(first.data).toEqual({ playlistId: id, liked: true, likeCount: 1 })
      expect(again.data).toEqual(first.data)
      const removed = await (await del(id, viewer)).json()
      expect(removed.data).toEqual({
        playlistId: id,
        liked: false,
        likeCount: 0,
      })
    }
    expect((await put(2_000_000_000, viewer)).status).toBe(404)
  })

  it('unlike on a private playlist never reveals it to a stranger', async () => {
    const del = (id: number, userId: string) =>
      call(like.DELETE, {
        method: 'DELETE',
        params: { playlistId: String(id) },
        userId,
      })
    expect((await del(ids.private, viewer)).status).toBe(404)
    expect((await del(ids.private, owner)).status).toBe(200)

    const { playlistRepository } = await import('@user/repositories/playlist')
    const row = await playlistRepository.create(owner, `${tag} flip`)
    await playlistRepository.update(row.id, { visibility: 'published' })
    await playlistRepository.like(row.id, viewer)
    await playlistRepository.update(row.id, { visibility: 'private' })
    const removed = await del(row.id, viewer)
    expect(removed.status).toBe(200)
    expect((await removed.json()).data.liked).toBe(false)
    expect((await del(row.id, viewer)).status).toBe(404)
  })

  it('search lists published only and never treats % or _ as wildcards', async () => {
    const search = async (q: string) => {
      const res = await call(collection.GET, {
        search: `?q=${encodeURIComponent(q)}`,
      })
      expect(res.status).toBe(200)
      return ((await res.json()).data as { id: number }[]).map((p) => p.id)
    }

    const all = await search(tag)
    expect(all).toContain(ids.published)
    expect(all).not.toContain(ids.unlisted)
    expect(all).not.toContain(ids.private)
    // `%` and `_` are separators: folded away on both sides, never wildcards.
    const separated = [named[0], named[2]].sort()
    expect((await search(`${tag}a%b`)).sort()).toEqual(separated)
    expect((await search(`${tag}a_b`)).sort()).toEqual(separated)
    expect(await search(`${tag}a%b`)).not.toContain(named[1])
    expect(await search(`${tag.toUpperCase()}AXB`)).toEqual([named[1]])
    expect(await search('%')).not.toContain(ids.private)
  })

  it('rejects out-of-range paging and oversized queries with 400', async () => {
    for (const search of ['?page=0', '?page=1001', `?q=${'x'.repeat(101)}`]) {
      expect([search, (await call(collection.GET, { search })).status]).toEqual(
        [search, 400]
      )
    }
  })

  it('keeps the owner routes session-gated', async () => {
    const res = await (ownerList.GET as Route)({
      request: new Request('http://localhost:4321/api/user/playlists'),
      params: {},
      locals: {},
    })
    expect(res.status).toBe(401)
  })
})
