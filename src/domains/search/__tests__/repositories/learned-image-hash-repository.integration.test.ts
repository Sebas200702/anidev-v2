/**
 * Integration tests for the learned-image-hash repository (S14) against a
 * real Postgres.
 *
 * @remarks
 * Opt-in via `RUN_DB_TESTS`; needs migration 0037 applied. Inserts throwaway
 * anime/user/learned rows (ids >= 990_100_000, `learned-test-*` users) and
 * removes them afterwards.
 *
 * Run: `RUN_DB_TESTS=1 bun x vitest run learned-image-hash-repository.integration`
 */
import type { Pool as PoolType } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS
const SAFE = 990_100_001
const OTHER = 990_100_002
const ADULT = 990_100_003
const SHA = 'e'.repeat(64)
const P = 0x8000000000000000n | 0b1010n
const D = 0x00ff00ff00ff00ffn
const USERS = ['learned-test-u1', 'learned-test-u2']

describe.skipIf(!enabled)('learnedImageHashRepository (integration)', () => {
  let repo: (typeof import('@search/repositories/learned-image-hash'))['learnedImageHashRepository']
  let pool: PoolType

  const base = (animeId: number, sha = SHA) => ({
    sha256: sha,
    phash: P,
    dhash: D,
    animeId,
  })
  const rows = async (sha = SHA) =>
    (
      await pool.query(
        'select * from image_search_learned_hash where sha256 = $1 order by id',
        [sha]
      )
    ).rows
  const wipe = async () => {
    await pool.query('delete from anime where mal_id = any($1)', [
      [SAFE, OTHER, ADULT],
    ])
    await pool.query('delete from "user" where id = any($1)', [USERS])
  }

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await wipe()
    await pool.query(
      `insert into anime (mal_id, title) values ($1,'learned safe'),($2,'learned other'),($3,'learned adult')`,
      [SAFE, OTHER, ADULT]
    )
    // is_adult is trigger-derived: force it after insert.
    await pool.query(
      'update anime set is_adult = (mal_id = $1) where mal_id = any($2)',
      [ADULT, [SAFE, OTHER, ADULT]]
    )
    for (const id of USERS) {
      await pool.query(
        `insert into "user" (id, name, email) values ($1, $1, $1 || '@test.invalid')`,
        [id]
      )
    }
    repo = (await import('@search/repositories/learned-image-hash'))
      .learnedImageHashRepository
  })

  afterAll(async () => {
    await wipe()
    await pool.end()
  })

  it('skips an automatic row once the automatic cap is reached', async () => {
    const sha = 'd'.repeat(64)
    await repo.record({
      ...base(SAFE, sha),
      source: 'llm',
      status: 'active',
      capAutomatic: 0,
    })
    expect(await rows(sha)).toHaveLength(0)
    await repo.record({
      ...base(SAFE, sha),
      source: 'user_confirmed',
      status: 'active',
      capAutomatic: 0,
    })
    expect(await rows(sha)).toHaveLength(1)
    await pool.query(
      'delete from image_search_learned_hash where sha256 = $1',
      [sha]
    )
  })

  it('records idempotently and serves active rows by sha256', async () => {
    await repo.record({ ...base(SAFE), source: 'llm', status: 'active' })
    await repo.record({ ...base(SAFE), source: 'llm', status: 'active' })
    expect(await rows()).toHaveLength(1)
    const found = await repo.findBySha256(SHA)
    expect(found).toMatchObject([
      { animeId: SAFE, source: 'llm', status: 'active', userId: null },
    ])
  })

  it('finds nearest by Hamming distance and hides adult anime', async () => {
    const SHA2 = 'd'.repeat(64)
    await repo.record({
      ...base(SAFE, SHA2),
      phash: P ^ 0b11n,
      dhash: D ^ 0b1n,
      source: 'trace_moe',
      status: 'active',
    })
    await repo.record({
      ...base(ADULT, SHA2),
      source: 'llm',
      status: 'active',
    })
    const near = await repo.findNearest({
      phash: P,
      dhash: D,
      maxPhashDistance: 8,
      limit: 10,
    })
    const mine = near.filter((n) => [SAFE, ADULT].includes(n.animeId))
    expect(mine.every((n) => n.animeId === SAFE)).toBe(true)
    expect(mine.map((n) => n.phashDistance)).toContain(2)
    expect(await repo.findBySha256(SHA2)).toHaveLength(1)
  })

  it('keeps corrections pending until two distinct users agree', async () => {
    const SHA3 = 'c'.repeat(64)
    const one = await repo.correct({
      ...base(OTHER, SHA3),
      userId: 'learned-test-u1',
    })
    const again = await repo.correct({
      ...base(OTHER, SHA3),
      userId: 'learned-test-u1',
    })
    expect(one.activated).toBe(false)
    expect(again.activated).toBe(false)
    expect(await repo.findBySha256(SHA3)).toHaveLength(0)
    const two = await repo.correct({
      ...base(OTHER, SHA3),
      userId: 'learned-test-u2',
    })
    expect(two.activated).toBe(true)
    const served = await repo.findBySha256(SHA3)
    expect(served.map((r) => r.source)).toEqual([
      'user_corrected',
      'user_corrected',
    ])
  })

  it('rejects automatic entries (same sha and perceptual neighbours) but not user ones', async () => {
    const SHA4 = 'b'.repeat(64)
    const SHA5 = 'a'.repeat(64)
    await repo.record({ ...base(SAFE, SHA4), source: 'llm', status: 'active' })
    await repo.record({
      ...base(SAFE, SHA5),
      dhash: D ^ 0b1n,
      source: 'trace_moe',
      status: 'active',
    })
    await repo.confirm({ ...base(SAFE, SHA4), userId: 'learned-test-u1' })
    await repo.reject({
      ...base(SAFE, SHA4),
      maxPhashDistance: 8,
      maxDhashDistance: 10,
    })
    expect((await repo.findBySha256(SHA4)).map((r) => r.source)).toEqual([
      'user_confirmed',
    ])
    expect(await repo.findBySha256(SHA5)).toHaveLength(0)
    // A rejected entry is not resurrected by a later automatic write.
    await repo.record({ ...base(SAFE, SHA4), source: 'llm', status: 'active' })
    expect((await repo.findBySha256(SHA4)).map((r) => r.source)).toEqual([
      'user_confirmed',
    ])
  })

  it('counts hits and checks anime eligibility', async () => {
    const SHA6 = '9'.repeat(64)
    await repo.record({
      ...base(SAFE, SHA6),
      phash: ~P & 0xffffffffffffffffn,
      source: 'llm',
      status: 'active',
    })
    const [entry] = await repo.findBySha256(SHA6)
    await repo.incrementHit(entry.id)
    await repo.incrementHit(entry.id)
    const { rows: hit } = await pool.query(
      'select hit_count from image_search_learned_hash where id = $1',
      [entry.id]
    )
    expect(hit[0].hit_count).toBe(2)
    expect(await repo.isEligibleAnime(SAFE)).toBe(true)
    expect(await repo.isEligibleAnime(ADULT)).toBe(false)
    expect(await repo.isEligibleAnime(990_199_999)).toBe(false)
  })
})
