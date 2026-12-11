/**
 * Integration tests for the system-playlist track queries (season, genre,
 * artist, popular) against a real Postgres.
 *
 * @module domains/music/__tests__/repositories/system-playlist-tracks.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`); needs migrations through 0027 applied. Self-seeding
 * in the reserved id range `999_027_xxx` (year 2999 keeps the season out of
 * real data); fixtures are removed in `afterAll`. The play-ranking cases skip
 * themselves when the database already holds plays of other tracks, because
 * those would compete with the fixtures.
 *
 * Fixture map: A1 (safe, score 9.5, members 999_000_001), A2 (`Rx - Hentai`,
 * score 1), A3 (safe, score 5, members 800_000_000). Tracks: 201/202 playable
 * on A1, 203 unplayable on A1, 204 playable but adult-only (A2), 205 playable
 * on A1 + A2, 206 playable on A3.
 *
 * Run locally: `RUN_DB_TESTS=1 bun run vitest run system-playlist-tracks.integration`
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { Pool as PgPool, PoolClient } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS

// Both T6c/T6d integration files seed playable tracks and plays that affect the
// popular ranking, so their fixtures live under one advisory lock.
const FIXTURE_LOCK = 999_027

const A1 = 999_027_101
const A2 = 999_027_102
const A3 = 999_027_103
const GENRE = 999_027_901
const [M1, M2, M3, M4, M5, M6] = [201, 202, 203, 204, 205, 206].map(
  (n) => 999_027_000 + n
)
const MUSIC_IDS = [M1, M2, M3, M4, M5, M6]
const PLAYABLE = [M1, M2, M4, M5, M6]
const THIRD_PARTY_PLAY_GUARD = `
  SELECT count(DISTINCT music_id)::int AS n FROM music_play
  WHERE played_at >= now() - interval '30 days' AND music_id <> ALL($1::int[])`

describe.skipIf(!enabled)('system playlist tracks (integration)', () => {
  let pool: PgPool
  let lock: PoolClient | undefined
  let repo: typeof import('@music/repositories/system-playlist-tracks')['systemPlaylistTracksRepository']
  let artistId: number

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    lock = await pool.connect()
    await lock.query('SELECT pg_advisory_lock($1)', [FIXTURE_LOCK])
    repo = (await import('@music/repositories/system-playlist-tracks'))
      .systemPlaylistTracksRepository

    await pool.query(
      `INSERT INTO anime (mal_id, title, type, rating, year, season, score, members) VALUES
        ($1,'T6d A1','TV','PG-13 - Teens 13 or older',2999,'winter',9.5,999000001),
        ($2,'T6d A2','TV','Rx - Hentai',2999,'winter',1,500),
        ($3,'T6d A3','TV','PG-13 - Teens 13 or older',2999,'winter',5,800000000)`,
      [A1, A2, A3]
    )
    await pool.query(
      `INSERT INTO genre (mal_id, name) VALUES ($1,'T6d Genre')`,
      [GENRE]
    )
    await pool.query(
      `INSERT INTO anime_genre (anime_id, genre_id) VALUES ($1,$3),($2,$3)`,
      [A1, A3, GENRE]
    )
    for (const id of MUSIC_IDS) {
      await pool.query(`INSERT INTO music (id, type) VALUES ($1,'OP')`, [id])
    }
    await pool.query(
      `INSERT INTO anime_music (anime_id, music_id) VALUES
        ($1,$4),($1,$5),($1,$6),($2,$7),($1,$8),($2,$8),($3,$9)`,
      [A1, A2, A3, M1, M2, M3, M4, M5, M6]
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
    // M3 has a version but no resolution: not playable.
    await pool.query(
      `INSERT INTO music_version (music_id, version, version_id) VALUES ($1,1,$2)`,
      [M3, M3 + 100_000]
    )
    const { rows } = await pool.query(
      `INSERT INTO artist (name) VALUES ('T6d Artist') RETURNING id`
    )
    artistId = rows[0].id
    await pool.query(
      `INSERT INTO music_artist (music_id, artist_id)
       SELECT unnest($1::int[]), $2`,
      [MUSIC_IDS, artistId]
    )
  })

  beforeEach(async () => {
    await pool.query('DELETE FROM music_play WHERE music_id = ANY($1)', [
      MUSIC_IDS,
    ])
  })

  afterAll(async () => {
    if (!pool) return
    await pool.query('DELETE FROM music WHERE id = ANY($1)', [MUSIC_IDS])
    await pool.query('DELETE FROM artist WHERE id = $1', [artistId])
    await pool.query('DELETE FROM anime WHERE mal_id = ANY($1)', [[A1, A2, A3]])
    await pool.query('DELETE FROM genre WHERE mal_id = $1', [GENRE])
    await lock?.query('SELECT pg_advisory_unlock($1)', [FIXTURE_LOCK])
    lock?.release()
    await pool.end()
  })

  const insertPlays = async (musicId: number, count: number, days = 0) => {
    await pool.query(
      `INSERT INTO music_play (music_id, played_at)
       SELECT $1, now() - make_interval(days => $3) FROM generate_series(1,$2)`,
      [musicId, count, days]
    )
  }

  const hasThirdPartyPlays = async () => {
    const { rows } = await pool.query(THIRD_PARTY_PLAY_GUARD, [MUSIC_IDS])
    return rows[0].n > 0
  }

  it('season: newest season counts only playable, non-adult tracks, best anime first', async () => {
    const [newest] = await repo.findRecentSeasons(1)
    expect(newest).toMatchObject({ year: 2999, season: 'winter' })
    expect(Number(newest.trackCount)).toBe(4)

    expect(await repo.findTracksBySeason(2999, 'winter', 50)).toEqual([
      M1,
      M2,
      M5,
      M6,
    ])
    expect(await repo.findTracksBySeason(2999, 'winter', 2)).toEqual([M1, M2])
  })

  it('genre: counts and orders playable, non-adult tracks, honoring the limit', async () => {
    const genres = await repo.findTopGenres(10_000)
    const mine = genres.find((row) => row.id === GENRE)
    expect(Number(mine?.trackCount)).toBe(4)

    expect(await repo.findTracksByGenre(GENRE, 50)).toEqual([M1, M2, M5, M6])
    expect(await repo.findTracksByGenre(GENRE, 3)).toEqual([M1, M2, M5])
  })

  it('artist: min-tracks threshold and playable/non-adult track list', async () => {
    const atFour = await repo.findTopArtists(10_000, 4)
    expect(Number(atFour.find((row) => row.id === artistId)?.trackCount)).toBe(
      4
    )
    const atFive = await repo.findTopArtists(10_000, 5)
    expect(atFive.find((row) => row.id === artistId)).toBeUndefined()

    expect(await repo.findTracksByArtist(artistId, 50)).toEqual([
      M1,
      M2,
      M5,
      M6,
    ])
  })

  it('popular: ranks by plays in the window, ties by lower id, skips unplayable, adult-only and old plays', async ({
    skip,
  }) => {
    if (await hasThirdPartyPlays()) skip()
    await insertPlays(M1, 3)
    await insertPlays(M2, 2)
    await insertPlays(M5, 2)
    await insertPlays(M6, 1)
    await insertPlays(M3, 10) // not playable
    await insertPlays(M4, 10) // adult-only
    await insertPlays(M6, 50, 40) // outside the 30-day window

    expect(await repo.findPopularTracks(3)).toEqual([M1, M2, M5])
    expect(await repo.findPopularTracks(4)).toEqual([M1, M2, M5, M6])
  })

  it('popular: falls back to MAL members when too few tracks were played', async ({
    skip,
  }) => {
    if (await hasThirdPartyPlays()) skip()
    await insertPlays(M1, 5)
    await insertPlays(M2, 5)

    // 2 distinct played tracks < min(20, limit 3) -> members ranking.
    // M1/M2/M5 sit on A1 (999_000_001), M6 on A3 (800_000_000).
    expect(await repo.findPopularTracks(3)).toEqual([M1, M2, M5])
    expect(await repo.findPopularTracks(4)).toEqual([M1, M2, M5, M6])
  })

  it('popular: switches to the play ranking once the threshold is met', async ({
    skip,
  }) => {
    if (await hasThirdPartyPlays()) skip()
    await insertPlays(M6, 4)
    await insertPlays(M5, 3)
    await insertPlays(M2, 2)

    // 3 distinct played tracks >= min(20, limit 3): plays win over members.
    expect(await repo.findPopularTracks(3)).toEqual([M6, M5, M2])
  })
})
