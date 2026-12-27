/**
 * The picture triggers of `media_revision` against a real Postgres.
 *
 * @module lib/db/__tests__/media-revision.integration
 * @remarks Opt-in (`RUN_DB_TESTS`). Self-seeding in a reserved id range
 * (`999_063_xxx`); removed in `afterAll`. A revision is
 * `max(revision) + sum(weight)`, `0` without an entry.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS

const A = 999_063_001
const B = 999_063_002

describe.skipIf(!enabled)('media_revision triggers (integration)', () => {
  let pool: PgPool

  const run = (sql: string, values: unknown[] = []) => pool.query(sql, values)

  const revision = async (id: number, type = 'staff') => {
    const { rows } = await run(
      `SELECT max(revision) + sum(weight) AS revision FROM media_revision
       WHERE entity_type=$1 AND entity_id=$2 GROUP BY entity_id`,
      [type, id]
    )
    return rows[0] ? Number(rows[0].revision) : 0
  }

  const add = (id: number, ...names: string[]) =>
    run(
      `INSERT INTO staff_media (staff_id, media_type, src, size)
       SELECT $1, 'poster', 'https://a/' || name, 'large' FROM unnest($2::text[]) name`,
      [id, names]
    )

  const clear = async () => {
    await run('DELETE FROM staff_media WHERE staff_id IN ($1,$2)', [A, B])
    await run('DELETE FROM media_revision WHERE entity_id IN ($1,$2)', [A, B])
  }

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await run(
      "INSERT INTO staff (mal_id, name) VALUES ($1,'A'), ($2,'B') ON CONFLICT DO NOTHING",
      [A, B]
    )
    await clear()
  })

  afterAll(async () => {
    if (!pool) return
    await clear()
    await run('DELETE FROM staff WHERE mal_id IN ($1,$2)', [A, B])
    await pool.end()
  })

  it('records the first pictures of an entity, and every addition', async () => {
    await add(A, '1', '2')
    const first = await revision(A)
    expect(first).toBeGreaterThan(0)
    await add(A, '3')
    expect(await revision(A)).toBeGreaterThan(first)
  })

  it('bumps on every replacement, always to a greater number', async () => {
    const before = await revision(A)
    await run("UPDATE staff_media SET src = src || 'x' WHERE staff_id=$1", [A])
    const after = await revision(A)
    expect(after).toBeGreaterThan(before)
    await run('DELETE FROM staff_media WHERE staff_id=$1', [A])
    expect(await revision(A)).toBeGreaterThan(after)
  })

  it('ignores an update that changes nothing a picture depends on', async () => {
    await add(B, '1')
    const before = await revision(B)
    await run('UPDATE staff_media SET src = src WHERE staff_id=$1', [B])
    expect(await revision(B)).toBe(before)
  })

  it('bumps both entities when a picture moves', async () => {
    await add(A, 'm')
    const before = await revision(A)
    await run('UPDATE staff_media SET staff_id=$1 WHERE staff_id=$2', [B, A])
    expect(await revision(A)).toBeGreaterThan(before)
    expect(await revision(B)).toBeGreaterThan(0)
  })

  it('counts an upsert that replaces a row', async () => {
    const before = await revision(B)
    await run(
      `INSERT INTO staff_media (staff_id, media_type, src, size)
       VALUES ($1,'poster','https://a/1','small')
       ON CONFLICT (staff_id, media_type, src) DO UPDATE SET size = excluded.size`,
      [B]
    )
    expect(await revision(B)).toBeGreaterThan(before)
  })

  it('keeps the writing transaction for the incremental read', async () => {
    const { rows } = await run(
      `SELECT count(*)::int AS n FROM media_revision
       WHERE entity_id=$1 AND xid >= pg_snapshot_xmin(pg_current_snapshot())`,
      [B]
    )
    expect(rows[0].n).toBe(0)
  })

  it('has its triggers on every picture table', async () => {
    const { rows } = await run(
      `SELECT c.relname, count(*)::int AS n FROM pg_trigger t
       JOIN pg_class c ON c.oid = t.tgrelid
       WHERE t.tgname LIKE 'media_revision_%' GROUP BY c.relname ORDER BY 1`
    )
    expect(rows).toEqual(
      [
        'anime_media',
        'artist_media',
        'character_media',
        'episode_media',
        'magazine_media',
        'manga_media',
        'manga_volume_info',
        'producer_media',
        'staff_media',
      ].map((relname) => ({ relname, n: 4 }))
    )
  })
})
