/**
 * Integration tests for the multi-anime pick quorum (S20) against a real
 * Postgres: a pick stays pending until two distinct users pick the same anime
 * for the same image, and pending picks are never served.
 *
 * @remarks
 * Opt-in via `RUN_DB_TESTS`. Inserts throwaway anime/users/rows and removes
 * them afterwards.
 *
 * Run: `RUN_DB_TESTS=1 bun x vitest run learned-image-hash-pick.integration`
 */
import type { Pool as PoolType } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS
const X = 990_100_011
const Y = 990_100_012
const SHA = 'd'.repeat(64)
const USERS = ['pick-test-u1', 'pick-test-u2']

describe.skipIf(!enabled)('learned pick quorum (integration)', () => {
  let repo: (typeof import('@search/repositories/learned-image-hash'))['learnedImageHashRepository']
  let pool: PoolType
  const input = (animeId: number, userId: string, sha = SHA) => ({
    sha256: sha,
    phash: 7n,
    dhash: 9n,
    animeId,
    userId,
  })
  const wipe = async () => {
    await pool.query('delete from anime where mal_id = any($1)', [[X, Y]])
    await pool.query('delete from "user" where id = any($1)', [USERS])
  }

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await wipe()
    await pool.query(
      `insert into anime (mal_id, title) values ($1,'pick x'),($2,'pick y')`,
      [X, Y]
    )
    await pool.query(
      'update anime set is_adult = false where mal_id = any($1)',
      [[X, Y]]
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

  it('stays pending for one user, even when the same user picks twice', async () => {
    const sha = '1'.repeat(64)
    expect((await repo.pick(input(X, USERS[0] as string, sha))).activated).toBe(
      false
    )
    expect((await repo.pick(input(X, USERS[0] as string, sha))).activated).toBe(
      false
    )
    expect(await repo.findBySha256(sha)).toHaveLength(0)
  })

  it('activates as user_confirmed when a second distinct user picks the same anime', async () => {
    const sha = '2'.repeat(64)
    await repo.pick(input(X, USERS[0] as string, sha))
    expect((await repo.pick(input(X, USERS[1] as string, sha))).activated).toBe(
      true
    )
    const served = await repo.findBySha256(sha)
    expect(served.map((r) => [r.animeId, r.source])).toEqual([
      [X, 'user_confirmed'],
      [X, 'user_confirmed'],
    ])
  })

  it('keeps two users who picked different anime pending', async () => {
    const sha = '3'.repeat(64)
    await repo.pick(input(X, USERS[0] as string, sha))
    expect((await repo.pick(input(Y, USERS[1] as string, sha))).activated).toBe(
      false
    )
    expect(await repo.findBySha256(sha)).toHaveLength(0)
  })

  const rowCount = async (sha: string) =>
    Number(
      (
        await pool.query(
          'select count(*)::int as n from image_search_learned_hash where sha256 = $1',
          [sha]
        )
      ).rows[0].n
    )

  it('keeps one row when the same user picks X and then confirms X', async () => {
    const sha = '4'.repeat(64)
    await repo.pick(input(X, USERS[0] as string, sha))
    await repo.confirm(input(X, USERS[0] as string, sha))
    expect(await rowCount(sha)).toBe(1)
    expect(await repo.findBySha256(sha)).toHaveLength(1)
  })

  it('reports active to a caller whose row another caller already activated', async () => {
    const sha = '6'.repeat(64)
    await repo.pick(input(X, USERS[0] as string, sha))
    await repo.pick(input(X, USERS[1] as string, sha))
    // The second caller's UPDATE activated both rows; the first one replays.
    expect((await repo.pick(input(X, USERS[0] as string, sha))).activated).toBe(
      true
    )
  })

  it('activates both rows without duplicates when two users pick concurrently', async () => {
    for (let i = 0; i < 8; i++) {
      const sha = String(i).repeat(63).concat('a')
      const [a, b] = await Promise.all([
        repo.pick(input(X, USERS[0] as string, sha)),
        repo.pick(input(X, USERS[1] as string, sha)),
      ])
      // The caller that finished before the other's insert was truly pending.
      expect(a.activated || b.activated).toBe(true)
      const { rows } = await pool.query(
        'select status from image_search_learned_hash where sha256 = $1',
        [sha]
      )
      expect(rows.map((r) => r.status)).toEqual(['active', 'active'])
    }
  })

  it('stops serving an activated pick once the anime turns adult', async () => {
    const sha = '5'.repeat(64)
    await repo.pick(input(X, USERS[0] as string, sha))
    await repo.pick(input(X, USERS[1] as string, sha))
    expect(await repo.findBySha256(sha)).toHaveLength(2)
    await pool.query('update anime set is_adult = true where mal_id = $1', [X])
    try {
      expect(await repo.findBySha256(sha)).toHaveLength(0)
    } finally {
      await pool.query('update anime set is_adult = false where mal_id = $1', [
        X,
      ])
    }
  })
})
