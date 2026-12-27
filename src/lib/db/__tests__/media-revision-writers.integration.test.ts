/**
 * Concurrent writers and compaction of the `media_revision` log.
 *
 * @module lib/db/__tests__/media-revision-writers.integration
 * @remarks Opt-in (`RUN_DB_TESTS`). Uses staff and manga `999_063_02x`.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { Pool as PgPool, PoolClient } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS

const A = 999_063_021
const B = 999_063_022
const INSERT = `INSERT INTO staff_media (staff_id, media_type, src, size)
  VALUES ($1, 'poster', 'https://a/' || $2, 'large')`
const UPDATE = `UPDATE staff_media SET src = src || 'x' WHERE staff_id=$1`

describe.skipIf(!enabled)('media_revision writers (integration)', () => {
  let pool: PgPool
  let first: PoolClient
  let second: PoolClient

  const revision = async (id: number, type = 'staff') => {
    const { rows } = await pool.query(
      `SELECT max(revision) + sum(weight) AS n FROM media_revision
       WHERE entity_type=$1 AND entity_id=$2`,
      [type, id]
    )
    return Number(rows[0].n ?? 0)
  }

  const clear = async () => {
    await pool.query('DELETE FROM staff_media WHERE staff_id IN ($1,$2)', [
      A,
      B,
    ])
    await pool.query('DELETE FROM manga_volume_info WHERE manga_id=$1', [A])
    await pool.query('DELETE FROM media_revision WHERE entity_id IN ($1,$2)', [
      A,
      B,
    ])
  }

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query(
      "INSERT INTO staff (mal_id, name) VALUES ($1,'A'), ($2,'B') ON CONFLICT DO NOTHING",
      [A, B]
    )
    await pool.query(
      "INSERT INTO manga (mal_id, title) VALUES ($1,'M') ON CONFLICT DO NOTHING",
      [A]
    )
    first = await pool.connect()
    second = await pool.connect()
  })

  beforeEach(() => clear())

  afterAll(async () => {
    if (!pool) return
    first.release()
    second.release()
    await clear()
    await pool.query('DELETE FROM staff WHERE mal_id IN ($1,$2)', [A, B])
    await pool.query('DELETE FROM manga WHERE mal_id=$1', [A])
    await pool.end()
  })

  it('does not deadlock writers that take two entities in turn', async () => {
    await pool.query(INSERT, [A, 'a'])
    await pool.query(INSERT, [B, 'b'])
    await first.query('BEGIN')
    await second.query('BEGIN')
    await first.query(UPDATE, [A])
    await second.query(INSERT, [B, 'b2'])
    const both = Promise.all([
      first.query(UPDATE, [B]).then(() => first.query('COMMIT')),
      second.query(INSERT, [A, 'a2']).then(() => second.query('COMMIT')),
    ])
    await expect(both).resolves.toHaveLength(2)
  })

  it('records concurrent first pictures, and a late commit raises it', async () => {
    await first.query('BEGIN')
    await second.query('BEGIN')
    await first.query(INSERT, [A, '1'])
    await second.query(INSERT, [A, '2'])
    await second.query('COMMIT')
    const between = await revision(A)
    expect(between).toBeGreaterThan(0)
    await first.query('COMMIT')
    expect(await revision(A)).toBeGreaterThan(between)
  })

  it('keeps every number when the log is compacted', async () => {
    for (const name of ['1', '2', '3']) await pool.query(INSERT, [A, name])
    const before = await revision(A)
    const merged = await pool.query('SELECT media_revision_compact() AS n')
    expect(Number(merged.rows[0].n)).toBeGreaterThanOrEqual(3)
    expect(await revision(A)).toBe(before)
    await pool.query(UPDATE, [A])
    expect(await revision(A)).toBeGreaterThan(before)
  })

  it('records a volume cover, not the rest of its row', async () => {
    const add = (volume: number, cover: string | null) =>
      pool.query(
        'INSERT INTO manga_volume_info (manga_id, volume, cover_url) VALUES ($1,$2,$3)',
        [A, volume, cover]
      )
    await add(1, null)
    expect(await revision(A, 'manga')).toBe(0)
    await add(2, 'https://a/c.jpg')
    const added = await revision(A, 'manga')
    expect(added).toBeGreaterThan(0)
    await pool.query(
      "UPDATE manga_volume_info SET cover_locale='ja', updated_at=now() WHERE manga_id=$1",
      [A]
    )
    expect(await revision(A, 'manga')).toBe(added)
    await pool.query(
      "UPDATE manga_volume_info SET cover_url='https://a/d.jpg' WHERE manga_id=$1 AND volume=2",
      [A]
    )
    expect(await revision(A, 'manga')).toBeGreaterThan(added)
  })
})
