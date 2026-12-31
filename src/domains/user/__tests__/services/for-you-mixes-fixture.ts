/**
 * Self-seeding catalog fixture shared by the "For you" mix integration tests.
 *
 * @module domains/user/__tests__/services/for-you-mixes-fixture
 * @remarks
 * Reserved id range `999_028_xxx`. The tests that import it hold the same
 * advisory lock as `for-you-system-playlists.integration` (fixtures there and
 * here both change the popular ranking).
 *
 * Map: artist X on 601-618 (playable, anime A), 619 (playable, adult anime B)
 * and 620 (unplayable, anime A); artist Y on 601-608; artist Z on 701-705
 * (playable, anime C); artist W on 711-714 (playable, no anime). No genres, so
 * only artist, anime and play signals shape the mixes.
 */
import type { Pool, PoolClient } from 'pg'

export const FIXTURE_LOCK = 999_027
const n = (offset: number) => 999_028_000 + offset
export const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => n(from + index))

export const ANIME_A = n(901)
export const ANIME_B = n(902)
export const ANIME_C = n(903)
export const X_TRACKS = range(601, 618)
export const ADULT_TRACK = n(619)
export const UNPLAYABLE_TRACK = n(620)
export const Z_TRACKS = range(701, 705)
export const W_TRACKS = range(711, 714)
const PLAYABLE = [...X_TRACKS, ADULT_TRACK, ...Z_TRACKS, ...W_TRACKS]
const ALL_TRACKS = [...PLAYABLE, UNPLAYABLE_TRACK]

export interface FixtureArtists {
  x: number
  y: number
  z: number
  w: number
}

export const seedFixture = async (pool: Pool): Promise<FixtureArtists> => {
  await pool.query(
    `INSERT INTO anime (mal_id, title, type, rating, year, season, score, members) VALUES
      ($1,'T6e A','TV','PG-13 - Teens 13 or older',2998,'spring',9,1),
      ($2,'T6e B','TV','Rx - Hentai',2998,'spring',9,1),
      ($3,'T6e C','TV','PG-13 - Teens 13 or older',2998,'spring',8,1)`,
    [ANIME_A, ANIME_B, ANIME_C]
  )
  for (const id of ALL_TRACKS)
    await pool.query(`INSERT INTO music (id, type) VALUES ($1,'OP')`, [id])
  const link = (animeId: number, ids: number[]) =>
    pool.query(
      `INSERT INTO anime_music (anime_id, music_id) SELECT $1, unnest($2::int[])`,
      [animeId, ids]
    )
  await link(ANIME_A, [...X_TRACKS, UNPLAYABLE_TRACK])
  await link(ANIME_B, [ADULT_TRACK])
  await link(ANIME_C, Z_TRACKS)
  for (const id of ALL_TRACKS) {
    // The unplayable track has no theme version (files resolve on demand).
    if (id !== UNPLAYABLE_TRACK)
      await pool.query(
        `INSERT INTO music_version (music_id, version, version_id) VALUES ($1,1,$2)`,
        [id, id + 100_000]
      )
  }
  const artists: number[] = []
  for (const [name, ids] of [
    ['X', [...X_TRACKS, ADULT_TRACK, UNPLAYABLE_TRACK]],
    ['Y', range(601, 608)],
    ['Z', Z_TRACKS],
    ['W', W_TRACKS],
  ] as const) {
    const { rows } = await pool.query(
      `INSERT INTO artist (name) VALUES ($1) RETURNING id`,
      [`T6e artist ${name}`]
    )
    artists.push(rows[0].id)
    await pool.query(
      `INSERT INTO music_artist (music_id, artist_id) SELECT unnest($1::int[]), $2`,
      [ids, rows[0].id]
    )
  }
  const [x, y, z, w] = artists as [number, number, number, number]
  return { x, y, z, w }
}

export const cleanupFixture = async (
  pool: Pool,
  artists: FixtureArtists | undefined,
  users: string[]
) => {
  await pool.query('DELETE FROM "user" WHERE id = ANY($1)', [users])
  await pool.query('DELETE FROM music WHERE id = ANY($1)', [ALL_TRACKS])
  if (artists)
    await pool.query('DELETE FROM artist WHERE id = ANY($1)', [
      Object.values(artists),
    ])
  await pool.query('DELETE FROM anime WHERE mal_id = ANY($1)', [
    [ANIME_A, ANIME_B, ANIME_C],
  ])
}

/** One reference instant, so equal-age plays tie and the id breaks the tie. */
const BASE = new Date()

/** `count` plays of `musicId` by `userId`, `days` days before {@link BASE}. */
export const addPlays = (
  pool: Pool,
  userId: string,
  musicId: number,
  days: number,
  count = 1
) =>
  pool.query(
    `INSERT INTO music_play (music_id, user_id, played_at)
     SELECT $1, $2, $5::timestamptz - make_interval(days => $3) - make_interval(mins => g)
     FROM generate_series(1, $4) g`,
    [musicId, userId, days, count, BASE.toISOString()]
  )

/** The history behind the mix expectations; see the fixture map above. */
export const playHistory = async (pool: Pool, userId: string) => {
  await addPlays(pool, userId, X_TRACKS[0] as number, 2, 3)
  for (const id of range(602, 605)) await addPlays(pool, userId, id, 2, 2)
  await addPlays(pool, userId, n(606), 3, 1)
  for (const id of range(607, 611)) await addPlays(pool, userId, id, 40, 3)
  await addPlays(pool, userId, Z_TRACKS[0] as number, 10, 1)
  await addPlays(pool, userId, W_TRACKS[0] as number, 10, 1)
}

/** Inserts a throwaway user row the fixture cleanup later removes. */
export const insertTestUser = async (pool: Pool, id: string) => {
  await pool.query(`INSERT INTO "user" (id, name, email) VALUES ($1,$1,$2)`, [
    id,
    `${id}@example.test`,
  ])
}

export type ForYouFixtureContext = {
  pool: Pool
  lock: PoolClient
  artists: FixtureArtists
  forYouService: (typeof import('@user/services/for-you'))['forYouService']
}

/** Connects, takes the shared advisory lock and seeds the catalog fixture. */
export const openForYouFixture = async (
  maxConnections?: number
): Promise<ForYouFixtureContext> => {
  await import('dotenv/config')
  const { Pool } = await import('pg')
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ...(maxConnections ? { max: maxConnections } : {}),
  })
  const lock = await pool.connect()
  await lock.query('SELECT pg_advisory_lock($1)', [FIXTURE_LOCK])
  const { forYouService } = await import('@user/services/for-you')
  const artists = await seedFixture(pool)
  return { pool, lock, artists, forYouService }
}

/** Removes the seeded rows, releases the advisory lock and closes the pool. */
export const closeForYouFixture = async (
  {
    pool,
    lock,
    artists,
  }: { pool: Pool; lock?: PoolClient; artists?: FixtureArtists },
  users: string[]
) => {
  await cleanupFixture(pool, artists, users)
  await lock?.query('SELECT pg_advisory_unlock($1)', [FIXTURE_LOCK])
  lock?.release()
  await pool.end()
}
