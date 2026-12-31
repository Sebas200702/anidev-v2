/**
 * Concurrency integration test for the playlist repository (real Postgres).
 *
 * @module domains/user/__tests__/repositories/playlist-concurrency.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`); needs migrations through 0024 applied. Self-seeding:
 * six `music` rows in the reserved id range `999_030_xxx` plus throwaway users,
 * all removed in `afterAll` (playlists, tracks and likes cascade).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('playlist repository concurrency', () => {
  let repo: (typeof import('@user/repositories/playlist'))['playlistRepository']
  let db: (typeof import('@db/client'))['db']
  let tables: {
    user: (typeof import('@db/schemas/auth-schema'))['user']
    playlist: (typeof import('@db/schemas/playlist'))['playlist']
    playlistLike: (typeof import('@db/schemas/playlist-like'))['playlistLike']
    music: (typeof import('@db/schemas/music'))['music']
  }
  const musicIds = Array.from({ length: 6 }, (_, i) => 999_030_001 + i)
  const stamp = Date.now()
  const userIds = Array.from(
    { length: 12 },
    (_, index) => `playlist-cc-${stamp}-${index}`
  )
  const [owner, other, ...likers] = userIds

  const orderOf = async (playlistId: number) =>
    (await repo.listTracks(playlistId)).map((track) => track.musicId)

  beforeAll(async () => {
    await import('dotenv/config')
    repo = (await import('@user/repositories/playlist')).playlistRepository
    db = (await import('@db/client')).db
    const { user } = await import('@db/schemas/auth-schema')
    const { playlist } = await import('@db/schemas/playlist')
    const { playlistLike } = await import('@db/schemas/playlist-like')
    const { music } = await import('@db/schemas/music')
    tables = { user, playlist, playlistLike, music }
    await db
      .insert(music)
      .values(musicIds.map((id) => ({ id, type: 'OP' as const })))
    await db.insert(user).values(
      userIds.map((id) => ({
        id,
        name: 'Playlist CC',
        email: `${id}@example.test`,
        emailVerified: false,
      }))
    )
  })

  afterAll(async () => {
    if (!db) return
    const { inArray } = await import('drizzle-orm')
    await db.delete(tables.user).where(inArray(tables.user.id, userIds))
    await db.delete(tables.music).where(inArray(tables.music.id, musicIds))
  })

  it('never exceeds the per-user cap under parallel creates', async () => {
    await repo.createWithinCap(owner, 'seed 1', 5)
    await repo.createWithinCap(owner, 'seed 2', 5)
    await repo.createWithinCap(owner, 'seed 3', 5)

    const results = await Promise.all(
      Array.from({ length: 12 }, (_, index) =>
        repo.createWithinCap(owner, `race ${index}`, 5)
      )
    )

    expect(results.filter((r) => r.status === 'created')).toHaveLength(2)
    expect(results.filter((r) => r.status === 'limit')).toHaveLength(10)
    expect(await repo.countByUser(owner)).toBe(5)
  })

  it('shares the cap between parallel creates and duplicates', async () => {
    const source = await repo.create(owner, 'shared source')
    await repo.update(source.id, { visibility: 'published' })
    await repo.addTrack(source.id, musicIds[0], 10)
    await repo.addTrack(source.id, musicIds[1], 10)
    await repo.createWithinCap(other, 'other 1', 4)
    await repo.createWithinCap(other, 'other 2', 4)

    const duplicate = () =>
      repo.duplicate({
        sourceId: source.id,
        userId: other,
        maxPlaylists: 4,
        maxTracks: 10,
      })
    const results = await Promise.all([
      duplicate(),
      duplicate(),
      duplicate(),
      repo.createWithinCap(other, 'racing create', 4),
      repo.createWithinCap(other, 'racing create 2', 4),
    ])

    expect(results.filter((r) => r.status === 'limit')).toHaveLength(3)
    expect(await repo.countByUser(other)).toBe(4)
    const copies = (await repo.listByUser(other)).filter(
      (row) => row.sourcePlaylistId === source.id
    )
    for (const copy of copies) {
      expect(await orderOf(copy.id)).toEqual([musicIds[0], musicIds[1]])
    }
  })

  it('keeps positions unique and the order consistent when reorder races add and remove', async () => {
    for (let round = 0; round < 8; round++) {
      const list = await repo.create(owner, `reorder ${round}`)
      const [a, b, c, d, extra] = musicIds
      for (const id of [a, b, c, d]) await repo.addTrack(list.id, id, 10)
      const proposed = [d, c, b, a]

      const [reorder, added] = await Promise.all([
        repo.reorder(list.id, proposed),
        repo.addTrack(list.id, extra, 10),
        repo.removeTrack(list.id, a),
      ])

      const rows = await repo.listTracks(list.id)
      const positions = rows.map((row) => row.position)
      expect(new Set(positions).size).toBe(positions.length)
      expect(added.status).toBe('added')
      expect(rows.map((row) => row.musicId)).toContain(extra)
      if (reorder === 'ok') {
        const survivors = rows
          .map((row) => row.musicId)
          .filter((id) => id !== extra)
        expect(survivors).toEqual(proposed.filter((id) => id !== a))
      }
    }
  })

  it('answers invalid, and writes nothing, for a stale permutation', async () => {
    const list = await repo.create(owner, 'stale')
    for (const id of musicIds.slice(0, 3)) await repo.addTrack(list.id, id, 10)
    const before = await orderOf(list.id)

    expect(await repo.reorder(list.id, [...before].reverse().slice(1))).toBe(
      'invalid'
    )
    expect(await orderOf(list.id)).toEqual(before)
  })

  it('keeps like_count equal to the like rows under parallel like and unlike', async () => {
    const { and, count, eq } = await import('drizzle-orm')
    const list = await repo.create(owner, 'liked')
    await repo.update(list.id, { visibility: 'published' })

    await Promise.all([
      ...likers.map((id) => repo.like(list.id, id)),
      ...likers.map((id) => repo.like(list.id, id)),
    ])
    await Promise.all([
      ...likers.slice(0, 4).map((id) => repo.unlike(list.id, id)),
      ...likers.slice(0, 4).map((id) => repo.unlike(list.id, id)),
      ...likers.slice(4).map((id) => repo.like(list.id, id)),
    ])

    const [stored] = await db
      .select({ likeCount: tables.playlist.likeCount })
      .from(tables.playlist)
      .where(eq(tables.playlist.id, list.id))
    const [rows] = await db
      .select({ total: count() })
      .from(tables.playlistLike)
      .where(and(eq(tables.playlistLike.playlistId, list.id)))
    expect(stored.likeCount).toBe(likers.length - 4)
    expect(rows.total).toBe(stored.likeCount)
  })
})
