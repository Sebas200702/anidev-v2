/**
 * Integration tests for the season generator + `upsertSystemPlaylist`
 * idempotence and for the "For you" recommendation, against a real Postgres.
 *
 * @module domains/user/__tests__/services/for-you-system-playlists.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`); needs migrations through 0027 applied. Self-seeding
 * in the reserved id range `999_027_5xx` (year 2998 keeps the season out of
 * real data); fixtures, throwaway users and the test system playlist are
 * removed in `afterAll`. `forYouService` caches per user in Redis for 300 s, so
 * every case uses its own user id.
 *
 * Fixture map: anime B1 (safe, 2998 winter, score 9) with playable tracks
 * 501-505, unplayable 506; anime B2 (`Rx - Hentai`) with its own adult-only
 * playable track 507; one artist on 501-507; track 508 is playable with no
 * anime and no artist (a seed that yields no taste candidates).
 *
 * Run locally: `RUN_DB_TESTS=1 bun run vitest run for-you-system-playlists.integration`
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool, PoolClient } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS

// Both T6c/T6d integration files seed playable tracks and plays that affect the
// popular ranking, so their fixtures live under one advisory lock.
const FIXTURE_LOCK = 999_027

const B1 = 999_027_501
const B2 = 999_027_502
const [T1, T2, T3, T4, T5, T6, T7, T8] = [
  501, 502, 503, 504, 505, 506, 507, 508,
].map((n) => 999_027_000 + n)
const TRACKS = [T1, T2, T3, T4, T5, T6, T7, T8]
const PLAYABLE = [T1, T2, T3, T4, T5, T7, T8]
const KEY = 'it-t6d:season-2998-winter'
const RUN = Date.now()

describe.skipIf(!enabled)('system playlists + for you (integration)', () => {
  let pool: PgPool
  let lock: PoolClient | undefined
  let artistId: number
  let playlistRepository: typeof import('@user/repositories/playlist')['playlistRepository']
  let forYouService: typeof import('@user/services/for-you')['forYouService']
  let generateSeasonPlaylists: typeof import('@user/services/system-playlists/season')['generateSeasonPlaylists']
  const users: string[] = []

  const newUser = async (label: string) => {
    const id = `t6d-${label}-${RUN}`
    await pool.query(`INSERT INTO "user" (id, name, email) VALUES ($1,$1,$2)`, [
      id,
      `${id}@example.test`,
    ])
    users.push(id)
    return id
  }

  const play = (musicId: number, userId: string | null, days: number) =>
    pool.query(
      `INSERT INTO music_play (music_id, user_id, played_at)
       VALUES ($1,$2, now() - make_interval(days => $3))`,
      [musicId, userId, days]
    )

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    lock = await pool.connect()
    await lock.query('SELECT pg_advisory_lock($1)', [FIXTURE_LOCK])
    playlistRepository = (await import('@user/repositories/playlist'))
      .playlistRepository
    forYouService = (await import('@user/services/for-you')).forYouService
    generateSeasonPlaylists = (
      await import('@user/services/system-playlists/season')
    ).generateSeasonPlaylists

    await pool.query(
      `INSERT INTO anime (mal_id, title, type, rating, year, season, score, members) VALUES
        ($1,'T6d B1','TV','PG-13 - Teens 13 or older',2998,'winter',9,1),
        ($2,'T6d B2','TV','Rx - Hentai',2998,'winter',9.9,2)`,
      [B1, B2]
    )
    for (const id of TRACKS) {
      await pool.query(`INSERT INTO music (id, type) VALUES ($1,'OP')`, [id])
    }
    await pool.query(
      `INSERT INTO anime_music (anime_id, music_id) VALUES
        ($1,$3),($1,$4),($1,$5),($1,$6),($1,$7),($1,$8),($2,$9)`,
      [B1, B2, T1, T2, T3, T4, T5, T6, T7]
    )
    for (const id of PLAYABLE) {
      const versionId = id + 100_000
      await pool.query(
        `INSERT INTO music_version (music_id, version, version_id) VALUES ($1,1,$2)`,
        [id, versionId]
      )
      await pool.query(
        `INSERT INTO music_resolution (music_version_id, song_id, resolution) VALUES ($1,$1,'720')`,
        [versionId]
      )
    }
    await pool.query(
      `INSERT INTO music_version (music_id, version, version_id) VALUES ($1,1,$2)`,
      [T6, T6 + 100_000]
    )
    const { rows } = await pool.query(
      `INSERT INTO artist (name) VALUES ('T6d For You Artist') RETURNING id`
    )
    artistId = rows[0].id
    await pool.query(
      `INSERT INTO music_artist (music_id, artist_id)
       SELECT unnest($1::int[]), $2`,
      [[T1, T2, T3, T4, T5, T6, T7], artistId]
    )
  })

  afterAll(async () => {
    if (!pool) return
    await pool.query('DELETE FROM playlist WHERE generator_key = $1', [KEY])
    await pool.query('DELETE FROM "user" WHERE id = ANY($1)', [users])
    await pool.query('DELETE FROM music WHERE id = ANY($1)', [TRACKS])
    await pool.query('DELETE FROM artist WHERE id = $1', [artistId])
    await pool.query('DELETE FROM anime WHERE mal_id = ANY($1)', [[B1, B2]])
    await lock?.query('SELECT pg_advisory_unlock($1)', [FIXTURE_LOCK])
    lock?.release()
    await pool.end()
  })

  it('season generator lists only playable, non-adult tracks, best anime first, and is repeatable', async () => {
    const find = async () =>
      (await generateSeasonPlaylists()).find(
        (generated) => generated.generatorKey === 'season:2998-winter'
      )
    const first = await find()
    expect(first).toMatchObject({
      name: 'Anime songs: Winter 2998',
      musicIds: [T1, T2, T3, T4, T5],
    })
    expect(await find()).toEqual(first)
  })

  it('upsertSystemPlaylist twice yields the same tracks/order and keeps likes', async () => {
    const input = {
      generatorKey: KEY,
      name: 'T6d season',
      musicIds: [T3, T1, T2, T1, T5],
    }
    const tracksOf = async (id: number) =>
      (
        await pool.query(
          'SELECT music_id, position FROM playlist_track WHERE playlist_id = $1 ORDER BY position',
          [id]
        )
      ).rows

    const created = await playlistRepository.upsertSystemPlaylist(input)
    const liker = await newUser('liker')
    await playlistRepository.like(created.id, liker)
    const before = await tracksOf(created.id)
    expect(before.map((row) => row.music_id)).toEqual([T3, T1, T2, T5])

    const again = await playlistRepository.upsertSystemPlaylist(input)
    expect(again.id).toBe(created.id)
    expect(await tracksOf(created.id)).toEqual(before)
    const { rows } = await pool.query(
      `SELECT like_count, (SELECT count(*)::int FROM playlist_like WHERE playlist_id = $1) AS likes
       FROM playlist WHERE id = $1`,
      [created.id]
    )
    expect(rows[0]).toEqual({ like_count: 1, likes: 1 })
  })

  const mixIds = async (userId: string) => {
    const { mixes } = await forYouService.list(userId)
    return Object.fromEntries(
      await Promise.all(
        mixes.map(async (mix) => [
          mix.key,
          (await forYouService.getMix(userId, mix.key)).tracks.map(
            (card) => card.id
          ),
        ])
      )
    ) as Record<string, number[]>
  }

  it('for you: taste and anime mixes from history, only playable non-adult tracks, deterministic', async () => {
    const userId = await newUser('history')
    await play(T1, userId, 1)
    await play(T2, userId, 20)

    const mixes = await mixIds(userId)
    // The user's own tracks first, then the rest by best anime score, then id.
    expect(mixes[`taste:artist:${artistId}`]).toEqual([T1, T2, T3, T4, T5])
    expect(mixes[`anime:${B1}`]).toEqual([T1, T2, T3, T4, T5])
    // Discovery would only have T3-T5 (< 5 tracks): omitted.
    expect(mixes.discovery).toBeUndefined()
    expect(mixes.popular).toBeUndefined()

    const second = await newUser('history-again')
    await play(T1, second, 1)
    await play(T2, second, 20)
    expect(await mixIds(second)).toEqual(mixes)
  })

  it('for you: plays of other users and anonymous plays do not seed the taste', async () => {
    const owner = await newUser('other-owner')
    const viewer = await newUser('other-viewer')
    await play(T1, owner, 1)
    await play(T2, null, 1)
    expect(Object.keys(await mixIds(viewer))).toEqual(['popular'])
  })

  it('for you: no history falls back to one popular mix, and a seed without candidates does too', async () => {
    const empty = await newUser('empty')
    const { mixes } = await forYouService.list(empty)
    expect(mixes.map((mix) => mix.key)).toEqual(['popular'])
    expect(mixes[0]?.trackCount).toBeLessThanOrEqual(30)

    const lonely = await newUser('lonely')
    await play(T8, lonely, 1) // no artist, anime or genre: nothing to rank
    const lonelyMixes = await mixIds(lonely)
    expect(Object.keys(lonelyMixes)).toEqual(['popular'])
    expect(lonelyMixes.popular).not.toContain(T8)
  })

  it('for you: a mix saved as a playlist is a private snapshot in order', async () => {
    const userId = await newUser('saver')
    await play(T1, userId, 1)
    await play(T2, userId, 20)
    const saved = await forYouService.saveMix(userId, `anime:${B1}`)
    expect(saved).toMatchObject({
      name: 'Mix: T6d B1',
      visibility: 'private',
      sourcePlaylistId: null,
      trackCount: 5,
    })
    const { rows } = await pool.query(
      'SELECT music_id FROM playlist_track WHERE playlist_id = $1 ORDER BY position',
      [saved.id]
    )
    expect(rows.map((row) => row.music_id)).toEqual([T1, T2, T3, T4, T5])
    await pool.query('DELETE FROM playlist WHERE id = $1', [saved.id])
  })
})
