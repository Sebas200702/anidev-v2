/**
 * The picture revision reads against a real Postgres.
 *
 * @module domains/media/__tests__/repositories/media-revision.integration
 * @remarks Opt-in (`RUN_DB_TESTS`). Uses entity id `999_063_010`.
 */
import { afterAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS
const ID = 999_063_010

describe.skipIf(!enabled)('mediaRevisionRepository (integration)', () => {
  const load = async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    const { mediaRevisionRepository } = await import(
      '@media/repositories/media-revision'
    )
    const pool = new Pool({ connectionString: process.env.DATABASE_URL })
    return { pool, repo: mediaRevisionRepository }
  }

  afterAll(async () => {
    if (!enabled) return
    const { pool } = await load()
    await pool.query('DELETE FROM media_revision WHERE entity_id = $1', [ID])
    await pool.end()
  })

  it('reads what was written after a snapshot, even committed later', async () => {
    const { pool, repo } = await load()
    const writer = await pool.connect()
    await writer.query('BEGIN')
    await writer.query(
      `INSERT INTO media_revision (entity_type, entity_id, revision)
       VALUES ('anime', $1, 4999999999999)`,
      [ID]
    )
    const xmin = await repo.readXmin()
    // Without an entry it has the baseline of the install.
    const baseline = await repo.readOne('anime', ID)
    expect(baseline).toBeGreaterThan(0)
    await writer.query('COMMIT')
    writer.release()

    expect(await repo.readOne('anime', ID)).toBe(5_000_000_000_000)
    const rows = await repo.readSince(xmin)
    expect(rows).toContainEqual({
      entityType: 'anime',
      entityId: ID,
      revision: 5_000_000_000_000,
    })
    const all = await repo.readSince()
    expect(all).toEqual(expect.arrayContaining(rows))
    expect(all).toContainEqual({
      entityType: '*',
      entityId: 0,
      revision: baseline,
    })
    await pool.end()
  })
})
