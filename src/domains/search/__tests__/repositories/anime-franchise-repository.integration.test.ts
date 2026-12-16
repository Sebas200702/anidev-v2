/**
 * Integration tests for the anime-franchise repository against a real
 * Postgres (S19).
 *
 * @remarks
 * Opt-in via `RUN_DB_TESTS`. Inserts throwaway anime (ids >= 990_100_000) and
 * relations and removes them afterwards.
 *
 * Run: `RUN_DB_TESTS=1 bun x vitest run anime-franchise-repository.integration`
 */
import type { Pool as PoolType } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS
const BASE = 990_100_000
const A = BASE + 1 // A -Sequel-> B (stored once), B -Prequel-> A is the same link
const B = BASE + 2
const C = BASE + 3 // linked to A only through an Adaptation: not a franchise
const D = BASE + 4 // linked to E through a Side Story, stored reverse (E -> D)
const E = BASE + 5
const ADULT = BASE + 6 // sits between F and G
const F = BASE + 7
const G = BASE + 8
const CHAIN = Array.from({ length: 8 }, (_, i) => BASE + 20 + i) // 7 hops long
const ALL = [A, B, C, D, E, ADULT, F, G, ...CHAIN]

describe.skipIf(!enabled)('animeFranchiseRepository (integration)', () => {
  let repo: typeof import('@search/repositories/anime-franchise')['animeFranchiseRepository']
  let pool: PoolType

  const relate = (a: number, type: string, b: number) =>
    pool.query(
      'insert into anime_relation (anime_id, relation_type, related_anime_id) values ($1,$2,$3)',
      [a, type, b]
    )

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query('delete from anime where mal_id = any($1)', [ALL])
    for (const id of ALL) {
      await pool.query(
        `insert into anime (mal_id, title, is_adult) values ($1,'franchise-test',false)`,
        [id]
      )
    }
    // is_adult is trigger-derived: force it after insert.
    await pool.query('update anime set is_adult = true where mal_id = $1', [
      ADULT,
    ])
    await relate(A, 'Sequel', B)
    await relate(A, 'Adaptation', C)
    await relate(E, 'Side Story', D)
    await relate(F, 'Sequel', ADULT)
    await relate(ADULT, 'Sequel', G)
    for (let i = 0; i < CHAIN.length - 1; i++) {
      await relate(CHAIN[i] as number, 'Sequel', CHAIN[i + 1] as number)
    }
    repo = (await import('@search/repositories/anime-franchise'))
      .animeFranchiseRepository
  })

  afterAll(async () => {
    await pool.query('delete from anime where mal_id = any($1)', [ALL])
    await pool.end()
  })

  it('returns nothing for no ids', async () => {
    expect(await repo.groupByFranchise([])).toEqual([])
  })

  it('groups ids joined by a franchise relation in either direction', async () => {
    expect(await repo.groupByFranchise([B, A, E, D])).toEqual([
      [A, B],
      [D, E],
    ])
  })

  it('does not join ids linked only by an adaptation', async () => {
    expect(await repo.groupByFranchise([A, C])).toEqual([[A], [C]])
  })

  it('excludes adult ids and does not walk through adult anime', async () => {
    expect(await repo.groupByFranchise([F, ADULT, G])).toEqual([[F], [G]])
  })

  it('caps the walk depth (6 hops join, 7 do not) and ignores unknown ids', async () => {
    const first = CHAIN[0] as number
    expect(await repo.groupByFranchise([first, CHAIN[6] as number])).toEqual([
      [first, CHAIN[6] as number],
    ])
    expect(
      await repo.groupByFranchise([first, CHAIN[7] as number, BASE + 999])
    ).toEqual([[first], [CHAIN[7] as number]])
  })
})
