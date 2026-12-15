/**
 * Integration tests of the advanced-search filters of the music list and the
 * artist search against a real Postgres.
 *
 * @module domains/music/__tests__/repositories/music-advanced-filters.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Self-seeding in a reserved id range (`999_012_xxx`);
 * fixtures are removed in `afterAll`. Proves the real SQL of `year`
 * (`release_date` range), `provider` (`music_stream` subquery), the artist
 * `HAVING` filters and that list and count agree.
 *
 * Run locally: `RUN_DB_TESTS=1 bun run vitest run music-advanced-filters.integration`
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS

const ANIME = 999_012_101
const OPENING = 999_012_501
const ENDING = 999_012_502
const ARTIST = 999_012_701
const ARTIST_NAME = 'E2E Advanced Filter Artist'
const OPENING_TITLE = 'E2E Advanced Opening'

describe.skipIf(!enabled)('music advanced filters (integration)', () => {
  let pool: PgPool
  let list: typeof import('@music/repositories/music-list')['musicListRepository']
  let artists: typeof import('@music/repositories/artist-search')['artistSearchRepository']

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })

    await pool.query(
      `INSERT INTO anime (mal_id, title, type) VALUES ($1,'E2E Advanced Anime','TV') ON CONFLICT (mal_id) DO NOTHING`,
      [ANIME]
    )
    await pool.query(
      `INSERT INTO music (id, title, type, release_date) VALUES
       ($1,$3,'OP','2001-04-01'), ($2,'E2E Advanced Ending','ED',NULL)
       ON CONFLICT (id) DO NOTHING`,
      [OPENING, ENDING, OPENING_TITLE]
    )
    await pool.query(
      `INSERT INTO artist (id, name, mal_id) VALUES ($1,$2,NULL) ON CONFLICT (id) DO NOTHING`,
      [ARTIST, ARTIST_NAME]
    )
    await pool.query(
      `INSERT INTO music_artist (music_id, artist_id) VALUES ($1,$3), ($2,$3) ON CONFLICT DO NOTHING`,
      [OPENING, ENDING, ARTIST]
    )
    await pool.query(
      `INSERT INTO anime_music (anime_id, music_id) VALUES ($1,$2), ($1,$3) ON CONFLICT DO NOTHING`,
      [ANIME, OPENING, ENDING]
    )
    await pool.query(
      `INSERT INTO music_stream (music_id, provider, url) VALUES ($1,'spotify','https://open.spotify.com/track/e2e') ON CONFLICT DO NOTHING`,
      [OPENING]
    )
    // Lists show only playable songs (a theme version); cascades on delete.
    await pool.query(
      `INSERT INTO music_version (music_id, version, version_id) VALUES ($1,1,$1), ($2,1,$2) ON CONFLICT DO NOTHING`,
      [OPENING, ENDING]
    )

    list = (await import('@music/repositories/music-list')).musicListRepository
    artists = (await import('@music/repositories/artist-search'))
      .artistSearchRepository
  })

  afterAll(async () => {
    if (!pool) return
    const themes = [[OPENING, ENDING]]
    await pool.query(
      'DELETE FROM music_stream WHERE music_id = ANY($1)',
      themes
    )
    await pool.query('DELETE FROM anime_music WHERE music_id = ANY($1)', themes)
    await pool.query(
      'DELETE FROM music_artist WHERE music_id = ANY($1)',
      themes
    )
    await pool.query('DELETE FROM artist WHERE id = $1', [ARTIST])
    await pool.query('DELETE FROM music WHERE id = ANY($1)', themes)
    await pool.query('DELETE FROM anime WHERE mal_id = $1', [ANIME])
    await pool.end()
  })

  const listIds = async (filters: Record<string, unknown>) =>
    (
      await list.getMusicList({
        page: 1,
        limit: 50,
        query: OPENING_TITLE,
        ...filters,
      })
    ).map((row) => row.id)

  it('filters the music list by release year', async () => {
    expect(await listIds({ year: 2001 })).toContain(OPENING)
    expect(await listIds({ year: 2002 })).not.toContain(OPENING)
    expect(
      await list.getMusicListCount({ query: OPENING_TITLE, year: 2001 })
    ).toBeGreaterThanOrEqual(1)
  })

  it('filters the music list by any given provider', async () => {
    expect(await listIds({ provider: ['amazon', 'spotify'] })).toContain(
      OPENING
    )
    expect(await listIds({ provider: ['amazon'] })).not.toContain(OPENING)
  })

  it('browses the music list without a query', async () => {
    const rows = await list.getMusicList({
      page: 1,
      limit: 5,
      year: 2001,
      sort: 'title',
    })
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((row) => row.releaseDate?.startsWith('2001'))).toBe(true)
  })

  it('keeps the whole song count while filtering artists', async () => {
    const filters = { query: ARTIST_NAME, type: 'OP' as const, minSongs: 2 }
    const rows = await artists.search({ ...filters, page: 1, limit: 10 })
    expect(rows).toEqual([expect.objectContaining({ id: ARTIST, songs: 2 })])
    expect(await artists.count(filters)).toBe(1)
  })

  it('excludes artists failing a filter from list and count', async () => {
    for (const filters of [
      { query: ARTIST_NAME, minSongs: 3 },
      { query: ARTIST_NAME, provider: ['amazon'] },
    ]) {
      expect(await artists.search({ ...filters, page: 1, limit: 10 })).toEqual(
        []
      )
      expect(await artists.count(filters)).toBe(0)
    }
    expect(
      await artists.count({ query: ARTIST_NAME, provider: ['spotify'] })
    ).toBe(1)
  })
})
