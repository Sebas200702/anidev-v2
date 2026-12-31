/**
 * Artist search by the names of merged duplicates, against a real Postgres.
 *
 * @module domains/music/__tests__/repositories/artist-search-merged.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`); needs migration 0056. Self-seeding in the reserved
 * id range `999_056_xxx`; fixtures are removed in `afterAll`.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS

const [KEPT, HIDDEN, KANA, OTHER] = [101, 102, 103, 104].map(
  (n) => 999_056_000 + n
)
const SONG = 999_056_201
const ARTISTS = [HIDDEN, KANA, KEPT, OTHER]

describe.skipIf(!enabled)('search of merged artists (integration)', () => {
  let pool: PgPool
  let repo: (typeof import('@music/repositories/artist-search'))['artistSearchRepository']

  const find = async (query: string, page = 1, limit = 10) => {
    const rows = await repo.search({ query, page, limit })
    return rows.map(({ id }) => id)
  }

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    repo = (await import('@music/repositories/artist-search'))
      .artistSearchRepository

    await pool.query(
      `INSERT INTO artist (id, name) VALUES
        ($1,'Qqzv Boyz'), ($2,'Qqzv Other Qqzv Greeen')`,
      [KEPT, OTHER]
    )
    await pool.query(
      `INSERT INTO artist (id, name, name_native, merged_into) VALUES
        ($1,'Qqzv Greeen',NULL,$3), ($2,'鬱鑼鑼の歌手','ずずくすの仮名',$3)`,
      [HIDDEN, KANA, KEPT]
    )
    await pool.query("INSERT INTO music (id, type) VALUES ($1,'OP')", [SONG])
    for (const id of [KEPT, OTHER, HIDDEN]) {
      await pool.query(
        'INSERT INTO music_artist (music_id, artist_id) VALUES ($1,$2)',
        [SONG, id]
      )
    }
  })

  afterAll(async () => {
    if (!pool) return
    await pool.query('DELETE FROM music WHERE id = $1', [SONG])
    await pool.query('DELETE FROM artist WHERE id = ANY($1)', [ARTISTS])
    await pool.end()
  })

  it('answers a hidden name with the kept artist, ranked first', async () => {
    await expect(find('qqzv greeen')).resolves.toEqual([KEPT, OTHER])
    await expect(repo.count({ query: 'qqzv greeen' })).resolves.toBe(2)
  })

  it('finds the kept artist by a Japanese name or native name', async () => {
    await expect(find('鬱鑼鑼の歌手')).resolves.toEqual([KEPT])
    await expect(find('ずずくすの仮名')).resolves.toEqual([KEPT])
    await expect(repo.count({ query: '鬱鑼鑼' })).resolves.toBe(1)
  })

  it('lists the kept artist once, with the count and pages right', async () => {
    await expect(repo.count({ query: 'qqzv' })).resolves.toBe(2)
    const pages = [
      await find('qqzv', 1, 1),
      await find('qqzv', 2, 1),
      await find('qqzv', 3, 1),
    ]
    expect(pages.flat().sort()).toEqual([KEPT, OTHER])
    expect(pages[2]).toEqual([])
  })
})
