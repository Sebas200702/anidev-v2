/**
 * Integration: a reader group is also read from `manga_genre`.
 *
 * @module domains/manga/__tests__/repositories/manga-demographic.integration
 * @remarks Opt-in (`RUN_DB_TESTS`). Creates and removes its own work, plus a
 * probe genre and demographic sharing one made-up name; needs no catalog rows.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const PROBE_ID = 999_006_102
const PROBE_TITLE = 'Zqxw Genre Only Reader Group'
const BOTH_ID = 999_006_103
const BOTH_TITLE = 'Zqxw Doubly Linked Reader Group'
const PROBE_GROUP = 'Zqxw Reader Group'

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('manga reader groups (integration)', () => {
  let repo: typeof import('@manga/repositories/manga-list')['mangaListRepository']
  let pool: PgPool

  const cleanup = async () => {
    for (const table of ['manga_genre', 'manga_demographic']) {
      await pool.query(`DELETE FROM ${table} WHERE manga_id = ANY($1)`, [
        [PROBE_ID, BOTH_ID],
      ])
    }
    await pool.query('DELETE FROM manga WHERE mal_id = ANY($1)', [
      [PROBE_ID, BOTH_ID],
    ])
    await pool.query('DELETE FROM genre WHERE mal_id = $1', [PROBE_ID])
    await pool.query('DELETE FROM demographic WHERE mal_id = $1', [PROBE_ID])
  }

  beforeAll(async () => {
    await import('dotenv/config')
    ;({ mangaListRepository: repo } = await import(
      '@manga/repositories/manga-list'
    ))
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await cleanup()
    for (const work of [
      [PROBE_ID, PROBE_TITLE],
      [BOTH_ID, BOTH_TITLE],
    ]) {
      await pool.query(
        `INSERT INTO manga (mal_id, type, title, status)
         VALUES ($1,'manga',$2,'finished')`,
        work
      )
    }
    for (const table of ['genre', 'demographic']) {
      await pool.query(`INSERT INTO ${table} (mal_id, name) VALUES ($1,$2)`, [
        PROBE_ID,
        PROBE_GROUP,
      ])
    }
    await pool.query(
      'INSERT INTO manga_genre (manga_id, genre_id) VALUES ($1,$2), ($3,$2)',
      [PROBE_ID, PROBE_ID, BOTH_ID]
    )
    await pool.query(
      'INSERT INTO manga_demographic (manga_id, demographic_id) VALUES ($1,$2)',
      [BOTH_ID, PROBE_ID]
    )
  })

  afterAll(async () => {
    if (!pool) return
    await cleanup()
    await pool.end()
  })

  it('finds a work tagged only by genre, once', async () => {
    const filters = {
      page: 1,
      limit: 10,
      query: PROBE_TITLE,
      demographic: [PROBE_GROUP],
    }
    const rows = await repo.getMangaList(filters)
    expect(rows.map((r) => r.malId)).toEqual([PROBE_ID])
    await expect(repo.countMangaList(filters)).resolves.toBe(1)
  })

  it('returns and counts a work linked both ways once', async () => {
    const filters = {
      page: 1,
      limit: 10,
      query: BOTH_TITLE,
      demographic: [PROBE_GROUP],
    }
    const rows = await repo.getMangaList(filters)
    expect(rows.map((r) => r.malId)).toEqual([BOTH_ID])
    await expect(repo.countMangaList(filters)).resolves.toBe(1)
  })
})
