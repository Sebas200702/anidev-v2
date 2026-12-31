/**
 * Link of an anonymous user into an account, against a real Postgres.
 *
 * @module lib/auth/__tests__/link-anonymous.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`); needs every migration applied (through 0045).
 * Exercises the real `linkAnonymousAccount` SQL: every owned row moves,
 * unique-key conflicts resolve newest-wins (account-wins where listed) and
 * the denormalized like count follows. Rows are created with unique ids and
 * removed by the test (users cascade).
 *
 * Run locally against a throwaway database:
 * `RUN_DB_TESTS=1 DATABASE_URL=... bunx vitest run link-anonymous.integration`
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS

const OLD = '2024-01-01T00:00:00.000Z'
const NEW = '2025-01-01T00:00:00.000Z'

describe.skipIf(!enabled)('linkAnonymousAccount (real database)', () => {
  const stamp = Date.now()
  const base = 800_000_000 + (stamp % 100_000_000)
  const anon = `link-anon-${stamp}`
  const real = `link-real-${stamp}`
  const other = `link-other-${stamp}`
  const anonLate = `link-anon-q-${stamp}`
  const realEarly = `link-real-q-${stamp}`
  const users = [anon, real, other, anonLate, realEarly]
  const animeIds = [base + 1, base + 2, base + 3, base + 4]
  const mangaIds = [base + 1, base + 2, base + 3]
  const musicId = base + 1

  let db: (typeof import('@db/client'))['db']
  let sql: (typeof import('drizzle-orm'))['sql']
  let link: (typeof import('@lib/auth/link-anonymous'))['linkAnonymousAccount']

  const rows = async <T extends Record<string, unknown>>(
    query: ReturnType<typeof sql>
  ): Promise<T[]> => (await db.execute<T>(query)).rows as unknown as T[]
  const ids = (list: number[]) =>
    sql.join(
      list.map((id) => sql`${id}`),
      sql`,`
    )
  const scalar = async (query: ReturnType<typeof sql>) =>
    Object.values((await rows(query))[0] ?? {})[0]
  const insertId = async (query: ReturnType<typeof sql>) =>
    Number(await scalar(query))

  const playlists: Record<string, number> = {}
  const rooms: Record<string, number> = {}

  beforeAll(async () => {
    await import('dotenv/config')
    db = (await import('@db/client')).db
    sql = (await import('drizzle-orm')).sql
    link = (await import('@lib/auth/link-anonymous')).linkAnonymousAccount

    for (const id of users) {
      await db.execute(
        sql`insert into "user" (id, name, email, email_verified, is_anonymous)
          values (${id}, ${id}, ${`${id}@example.test`}, false, ${id.includes('anon')})`
      )
    }
    for (const id of animeIds) {
      await db.execute(
        sql`insert into anime (mal_id, title) values (${id}, ${`anime ${id}`})`
      )
      for (const number of [1, 2, 3]) {
        await db.execute(
          sql`insert into episode (anime_id, title, number)
            values (${id}, ${`ep ${number}`}, ${number})`
        )
      }
    }
    for (const id of mangaIds) {
      await db.execute(
        sql`insert into manga (mal_id, title) values (${id}, ${`manga ${id}`})`
      )
    }
    await db.execute(
      sql`insert into music (id, type) values (${musicId}, 'OP')`
    )

    const episodeOf = (anime: number, number: number) =>
      sql`(select id from episode where anime_id = ${anime} and number = ${number})`

    // user_anime_list: [0] anon newer, [1] account newer, [2] anon only, [3] account only
    const list = (user: string, anime: number, at: string, status: string) =>
      db.execute(
        sql`insert into user_anime_list (user_id, anime_id, status, updated_at)
          values (${user}, ${anime}, ${status}, ${at})`
      )
    await list(anon, animeIds[0], NEW, 'completed')
    await list(real, animeIds[0], OLD, 'dropped')
    await list(anon, animeIds[1], OLD, 'dropped')
    await list(real, animeIds[1], NEW, 'completed')
    await list(anon, animeIds[2], OLD, 'watching')
    await list(real, animeIds[3], OLD, 'watching')

    // watch_progress on anime[0]: ep1 anon newer, ep2 account newer, ep3 anon only
    const wp = (user: string, ep: number, at: string, seconds: number) =>
      db.execute(
        sql`insert into watch_progress
            (user_id, anime_id, episode_id, episode_number, progress_seconds, watched_at, updated_at)
          values (${user}, ${animeIds[0]}, ${episodeOf(animeIds[0], ep)}, ${ep}, ${seconds}, ${at}, ${at})`
      )
    await wp(anon, 1, NEW, 111)
    await wp(real, 1, OLD, 10)
    await wp(anon, 2, OLD, 20)
    await wp(real, 2, NEW, 222)
    await wp(anon, 3, OLD, 33)

    // manga_progress: [0] anon newer, [1] account newer, [2] anon only
    const mp = (user: string, manga: number, at: string, page: number) =>
      db.execute(
        sql`insert into manga_progress
            (user_id, manga_id, source, chapter_id, chapter_number, page, updated_at)
          values (${user}, ${manga}, 'src', ${`c${page}`}, 1, ${page}, ${at})`
      )
    await mp(anon, mangaIds[0], NEW, 11)
    await mp(real, mangaIds[0], OLD, 1)
    await mp(anon, mangaIds[1], OLD, 2)
    await mp(real, mangaIds[1], NEW, 22)
    await mp(anon, mangaIds[2], OLD, 3)

    // user_queue: anon newer than the account
    const queue = (user: string, at: string, label: string) =>
      db.execute(
        sql`insert into user_queue (user_id, snapshot, updated_at)
          values (${user}, ${JSON.stringify({ label })}::jsonb, ${at})`
      )
    await queue(anon, NEW, 'anon')
    await queue(real, OLD, 'real')
    // second pair: the account is newer
    await queue(anonLate, OLD, 'anon-late')
    await queue(realEarly, NEW, 'real-early')

    // playlists
    const playlist = async (user: string, name: string, likes: number) =>
      insertId(
        sql`insert into playlist (user_id, name, like_count)
          values (${user}, ${`${name} ${stamp}`}, ${likes}) returning id`
      )
    playlists.anonOwned = await playlist(anon, 'anon owned', 0)
    playlists.anonEmpty = await playlist(anon, 'anon second', 0)
    playlists.realOwned = await playlist(real, 'real owned', 2) // both like it
    playlists.otherOwned = await playlist(other, 'other owned', 1) // only anon likes it
    playlists.sharedLiked = await playlist(other, 'other shared', 2) // anon + real like it
    await db.execute(
      sql`insert into playlist_track (playlist_id, music_id, position)
        values (${playlists.anonOwned}, ${musicId}, 0)`
    )
    for (const [id, user] of [
      [playlists.realOwned, anon],
      [playlists.realOwned, real],
      [playlists.otherOwned, anon],
      [playlists.sharedLiked, anon],
      [playlists.sharedLiked, real],
    ] as const) {
      await db.execute(
        sql`insert into playlist_like (playlist_id, user_id) values (${id}, ${user})`
      )
    }

    // search history, music plays
    for (const query of ['one', 'two']) {
      await db.execute(
        sql`insert into search_history (user_id, scope, query) values (${anon}, 'anime', ${query})`
      )
    }
    await db.execute(
      sql`insert into search_history (user_id, scope, query) values (${real}, 'anime', 'mine')`
    )
    await db.execute(
      sql`insert into music_play (music_id, user_id) values (${musicId}, ${anon})`
    )

    // profile: both have one, the account keeps its own
    for (const [user, name] of [
      [anon, 'AnonName'],
      [real, 'RealName'],
    ] as const) {
      await db.execute(
        sql`insert into profile (id, user_id, name, last_name)
          values (${`prof-${user}`}, ${user}, ${name}, 'Last')`
      )
    }

    // party: anon owns a room (+ host membership), is also a member of
    // other's room together with the account, and of a second room alone.
    const room = async (owner: string, code: string) =>
      insertId(
        sql`insert into party_room (code, owner_id, name)
          values (${`${code}${stamp}`.slice(0, 20)}, ${owner}, ${code}) returning id`
      )
    rooms.anonRoom = await room(anon, 'ownA')
    rooms.sharedRoom = await room(other, 'shr')
    rooms.soloRoom = await room(other, 'solo')
    const member = (roomId: number, user: string, role: string) =>
      db.execute(
        sql`insert into party_member (room_id, user_id, role)
          values (${roomId}, ${user}, ${role})`
      )
    await member(rooms.anonRoom, anon, 'host')
    await member(rooms.sharedRoom, anon, 'listener')
    await member(rooms.sharedRoom, real, 'dj')
    await member(rooms.soloRoom, anon, 'listener')
  })

  afterAll(async () => {
    if (!db) return
    await db.execute(
      sql`delete from playlist where user_id in (${sql.join(
        users.map((u) => sql`${u}`),
        sql`,`
      )})`
    )
    await db.execute(
      sql`delete from "user" where id in (${sql.join(
        users.map((u) => sql`${u}`),
        sql`,`
      )})`
    )
    await db.execute(sql`delete from anime where mal_id in (${ids(animeIds)})`)
    await db.execute(sql`delete from manga where mal_id in (${ids(mangaIds)})`)
    await db.execute(sql`delete from music where id = ${musicId}`)
  })

  it('moves nothing when the source user is not anonymous', async () => {
    const ownedBy = async (user: string) =>
      (
        await rows<{ id: number }>(
          sql`select id from playlist where user_id = ${user} order by id`
        )
      ).map((r) => r.id)
    const roomsOf = async (user: string) =>
      Number(
        await scalar(
          sql`select count(*)::int from party_room where owner_id = ${user}`
        )
      )
    const otherPlaylists = await ownedBy(other)
    const realPlaylists = await ownedBy(real)
    const otherRooms = await roomsOf(other)
    expect(otherPlaylists.length).toBeGreaterThan(0)
    expect(otherRooms).toBeGreaterThan(0)

    await link({
      anonymousUser: { user: { id: other } },
      newUser: { user: { id: real, isAnonymous: false } },
    })

    expect(await ownedBy(other)).toEqual(otherPlaylists)
    expect(await ownedBy(real)).toEqual(realPlaylists)
    expect(await roomsOf(other)).toBe(otherRooms)
  })

  it('moves every row, resolves conflicts and leaves nothing behind', async () => {
    await link({
      anonymousUser: { user: { id: anon } },
      newUser: { user: { id: real, isAnonymous: false } },
    })
    await link({
      anonymousUser: { user: { id: anonLate } },
      newUser: { user: { id: realEarly, isAnonymous: false } },
    })

    // lists: newest wins per anime, other rows move, updated_at is kept
    const list = await rows<{ anime_id: number; status: string; at: string }>(
      sql`select anime_id, status, updated_at::text as at from user_anime_list
        where user_id = ${real} order by anime_id`
    )
    expect(list.map((r) => [r.anime_id, r.status])).toEqual([
      [animeIds[0], 'completed'], // anon newer
      [animeIds[1], 'completed'], // account newer
      [animeIds[2], 'watching'], // moved
      [animeIds[3], 'watching'], // untouched
    ])
    const moved = list.find((r) => r.anime_id === animeIds[2])
    expect(new Date(moved?.at ?? 0).toISOString()).toBe(OLD)

    const watch = await rows<{
      episode_number: number
      progress_seconds: number
    }>(
      sql`select episode_number, progress_seconds from watch_progress
        where user_id = ${real} order by episode_number`
    )
    expect(watch).toEqual([
      { episode_number: 1, progress_seconds: 111 },
      { episode_number: 2, progress_seconds: 222 },
      { episode_number: 3, progress_seconds: 33 },
    ])

    const manga = await rows<{ manga_id: number; page: number }>(
      sql`select manga_id, page from manga_progress where user_id = ${real} order by manga_id`
    )
    expect(manga.map((r) => [r.manga_id, r.page])).toEqual([
      [mangaIds[0], 11],
      [mangaIds[1], 22],
      [mangaIds[2], 3],
    ])

    // queue: newest wins in both directions
    const queueOf = async (user: string) =>
      (
        await rows<{ label: string }>(
          sql`select snapshot->>'label' as label from user_queue where user_id = ${user}`
        )
      ).map((r) => r.label)
    expect(await queueOf(real)).toEqual(['anon'])
    expect(await queueOf(realEarly)).toEqual(['real-early'])

    // playlists (+ tracks) now belong to the account
    const owned = await rows<{ id: number }>(
      sql`select id from playlist where user_id = ${real} order by id`
    )
    expect(owned.map((r) => r.id)).toEqual(
      [playlists.anonOwned, playlists.anonEmpty, playlists.realOwned].sort(
        (a, b) => a - b
      )
    )
    expect(
      await scalar(
        sql`select count(*)::int from playlist_track where playlist_id = ${playlists.anonOwned}`
      )
    ).toBe(1)

    // likes: duplicates dropped with the count adjusted, the rest moved
    const likeCount = (id: number) =>
      scalar(sql`select like_count from playlist where id = ${id}`)
    expect(await likeCount(playlists.realOwned)).toBe(1)
    expect(await likeCount(playlists.sharedLiked)).toBe(1)
    expect(await likeCount(playlists.otherOwned)).toBe(1)
    const likesOf = async (id: number) =>
      (
        await rows<{ user_id: string }>(
          sql`select user_id from playlist_like where playlist_id = ${id} order by user_id`
        )
      ).map((r) => r.user_id)
    expect(await likesOf(playlists.realOwned)).toEqual([real])
    expect(await likesOf(playlists.sharedLiked)).toEqual([real])
    expect(await likesOf(playlists.otherOwned)).toEqual([real])

    // search history and plays move
    expect(
      await scalar(
        sql`select count(*)::int from search_history where user_id = ${real}`
      )
    ).toBe(3)
    expect(
      await scalar(
        sql`select count(*)::int from music_play where user_id = ${real}`
      )
    ).toBe(1)

    // profile: the account keeps its own
    expect(
      (
        await rows<{ name: string }>(
          sql`select name from profile where user_id = ${real}`
        )
      ).map((r) => r.name)
    ).toEqual(['RealName'])

    // party: account membership wins the shared room, the rest moves
    const members = await rows<{ room_id: number; role: string }>(
      sql`select room_id, role from party_member where user_id = ${real} order by room_id`
    )
    const byRoom = new Map(members.map((m) => [m.room_id, m.role]))
    expect(byRoom.get(rooms.sharedRoom)).toBe('dj')
    expect(byRoom.get(rooms.anonRoom)).toBe('host')
    expect(byRoom.get(rooms.soloRoom)).toBe('listener')
    expect(byRoom.size).toBe(3)
    expect(
      await scalar(
        sql`select owner_id from party_room where id = ${rooms.anonRoom}`
      )
    ).toBe(real)

    // nothing is left on either anonymous id
    for (const [table, column] of [
      ['user_anime_list', 'user_id'],
      ['watch_progress', 'user_id'],
      ['manga_progress', 'user_id'],
      ['user_queue', 'user_id'],
      ['playlist', 'user_id'],
      ['playlist_like', 'user_id'],
      ['search_history', 'user_id'],
      ['music_play', 'user_id'],
      ['profile', 'user_id'],
      ['party_member', 'user_id'],
      ['party_room', 'owner_id'],
    ] as const) {
      expect(
        await scalar(
          sql`select count(*)::int from ${sql.identifier(table)}
            where ${sql.identifier(column)} in (${anon}, ${anonLate})`
        ),
        table
      ).toBe(0)
    }
  })
})
