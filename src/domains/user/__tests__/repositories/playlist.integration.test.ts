/**
 * Integration test for the playlist repository against a real Postgres.
 *
 * @module domains/user/__tests__/repositories/playlist.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`); needs migration 0024 applied. Self-seeding: three `music`
 * rows in the reserved id range `999_029_xxx` and a throwaway user, all
 * removed in `afterAll` (playlist rows cascade).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('playlist repository (integration)', () => {
  let repo: (typeof import('@user/repositories/playlist'))['playlistRepository']
  let db: (typeof import('@db/client'))['db']
  let userTable: (typeof import('@db/schemas/auth-schema'))['user']
  const musicIds = [999_029_001, 999_029_002, 999_029_003]
  const userId = `playlist-it-${Date.now()}`

  beforeAll(async () => {
    await import('dotenv/config')
    repo = (await import('@user/repositories/playlist')).playlistRepository
    db = (await import('@db/client')).db
    userTable = (await import('@db/schemas/auth-schema')).user
    const { music } = await import('@db/schemas/music')
    await db
      .insert(music)
      .values(musicIds.map((id) => ({ id, type: 'OP' as const })))
    await db.insert(userTable).values({
      id: userId,
      name: 'Playlist IT',
      email: `${userId}@example.test`,
      emailVerified: false,
    })
  })

  afterAll(async () => {
    const { eq, inArray } = await import('drizzle-orm')
    const { music } = await import('@db/schemas/music')
    await db.delete(userTable).where(eq(userTable.id, userId))
    await db.delete(music).where(inArray(music.id, musicIds))
  })

  it('appends in order, rejects duplicates and caps, reorders and cascades', async () => {
    const created = await repo.create(userId, 'IT list')
    const [a, b, c] = musicIds

    expect(await repo.addTrack(created.id, a, 3)).toEqual({
      status: 'added',
      position: 0,
    })
    expect(await repo.addTrack(created.id, b, 3)).toEqual({
      status: 'added',
      position: 1,
    })
    expect(await repo.addTrack(created.id, a, 3)).toEqual({
      status: 'duplicate',
    })
    expect(await repo.addTrack(created.id, c, 3)).toMatchObject({
      status: 'added',
    })
    expect(await repo.addTrack(created.id, c, 2)).toEqual({ status: 'full' })

    await repo.reorder(created.id, [c, a, b])
    expect((await repo.listTracks(created.id)).map((t) => t.musicId)).toEqual([
      c,
      a,
      b,
    ])
    expect((await repo.findOwned(userId, created.id))?.trackCount).toBe(3)
    expect(await repo.findOwned('someone-else', created.id)).toBeUndefined()

    expect(await repo.removeTrack(created.id, a)).toBe(true)
    expect(await repo.removeTrack(created.id, a)).toBe(false)

    await repo.remove(created.id)
    expect(await repo.listTracks(created.id)).toEqual([])
  })

  it('keeps system playlists out of the owner scope and replaces them idempotently', async () => {
    const key = `test:${userId}`
    const first = await repo.upsertSystemPlaylist({
      generatorKey: key,
      name: 'Generated',
      musicIds: musicIds.slice(0, 2),
    })
    const again = await repo.upsertSystemPlaylist({
      generatorKey: key,
      name: 'Generated',
      musicIds: musicIds.slice(0, 2),
    })

    expect(again).toEqual(first)
    expect((await repo.listTracks(first.id)).map((t) => t.position)).toEqual([
      0, 1,
    ])
    expect(await repo.findOwned(userId, first.id)).toBeUndefined()
    expect(await repo.listByUser(userId)).not.toContainEqual(
      expect.objectContaining({ id: first.id })
    )
    const published = await repo.findPublished({
      ownerKind: 'system',
      sort: 'recent',
      limit: 50,
      offset: 0,
    })
    expect(published.map((p) => p.id)).toContain(first.id)

    const { db: client } = await import('@db/client')
    const { playlist } = await import('@db/schemas/playlist')
    const { eq } = await import('drizzle-orm')
    await client.delete(playlist).where(eq(playlist.id, first.id))
  })

  it('likes idempotently, then duplicates into an independent private copy', async () => {
    const source = await repo.create(userId, 'Source')
    await repo.addTrack(source.id, musicIds[0], 10)
    expect(await repo.like(source.id, userId)).toEqual({
      status: 'unavailable',
    })

    await repo.update(source.id, { visibility: 'unlisted' })
    expect(await repo.findSharedById(source.id)).toBeDefined()
    expect(await repo.findPublishedById(source.id)).toBeUndefined()
    const listed = await repo.findPublished({
      sort: 'recent',
      limit: 50,
      offset: 0,
    })
    expect(listed.map((p) => p.id)).not.toContain(source.id)
    await repo.update(source.id, { visibility: 'published' })
    await repo.like(source.id, userId)
    expect(await repo.like(source.id, userId)).toMatchObject({
      status: 'unchanged',
      likeCount: 1,
    })

    const copy = await repo.duplicate({
      sourceId: source.id,
      userId,
      maxPlaylists: 200,
      maxTracks: 1000,
    })
    if (copy.status !== 'created') throw new Error('copy not created')
    const stored = await repo.findOwned(userId, copy.id)
    expect(stored).toMatchObject({
      visibility: 'private',
      likeCount: 0,
      sourcePlaylistId: source.id,
      trackCount: 1,
    })

    await repo.removeTrack(copy.id, musicIds[0])
    expect((await repo.findOwned(userId, source.id))?.trackCount).toBe(1)

    expect(await repo.unlike(source.id, userId)).toMatchObject({
      status: 'changed',
      likeCount: 0,
    })
    await repo.remove(source.id)
    expect((await repo.findOwned(userId, copy.id))?.sourcePlaylistId).toBeNull()
  })
})
