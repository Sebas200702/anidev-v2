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
// Leaf rule rows, kept out of ALL: the former recursive walk has no leaf rule.
const SEED = BASE + 40 // TV seed -Side Story-> SPECIAL
const SPECIAL = BASE + 41 // type Special: kept as a leaf, not expanded
const BEYOND = BASE + 42 // TV reachable only through SPECIAL
const LEAF_ROWS = [SEED, SPECIAL, BEYOND]
const CLEANUP = [...ALL, ...LEAF_ROWS]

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
    await pool.query('delete from anime where mal_id = any($1)', [CLEANUP])
    for (const id of CLEANUP) {
      await pool.query(
        `insert into anime (mal_id, title, type, is_adult) values ($1,'franchise-test',$2,false)`,
        [id, id === SPECIAL ? 'Special' : 'TV']
      )
    }
    // is_adult is trigger-derived: force it after insert.
    await pool.query('update anime set is_adult = true where mal_id = $1', [
      ADULT,
    ])
    await relate(A, 'Sequel', B)
    await relate(A, 'Adaptation', C)
    await relate(E, 'Side Story', D)
    await relate(SEED, 'Side Story', SPECIAL)
    await relate(SPECIAL, 'Side Story', BEYOND)
    await relate(F, 'Sequel', ADULT)
    await relate(ADULT, 'Sequel', G)
    for (let i = 0; i < CHAIN.length - 1; i++) {
      await relate(CHAIN[i] as number, 'Sequel', CHAIN[i + 1] as number)
    }
    repo = (await import('@search/repositories/anime-franchise'))
      .animeFranchiseRepository
  })

  afterAll(async () => {
    await pool.query('delete from anime where mal_id = any($1)', [CLEANUP])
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

  it('returns the same groups as the former per-seed recursive walk', async () => {
    const { sql } = await import('drizzle-orm')
    const { db } = await import('@db/client')
    const { FRANCHISE_RELATION_TYPES, FRANCHISE_MAX_DEPTH, toComponents } =
      await import('@search/repositories/anime-franchise/components')
    const types = sql.join(
      FRANCHISE_RELATION_TYPES.map((t) => sql`${t}`),
      sql`, `
    )
    const former = async (ids: number[]) => {
      const list = sql.join(
        ids.map((id) => sql`${id}`),
        sql`, `
      )
      const { rows } = await db.execute<{ seed: number; reached: number }>(sql`
        WITH RECURSIVE walk(seed, node, depth) AS (
          SELECT a.mal_id, a.mal_id, 0 FROM anime a
          WHERE a.mal_id IN (${list}) AND NOT a.is_adult
          UNION
          SELECT w.seed, n.mal_id, w.depth + 1 FROM walk w
          CROSS JOIN LATERAL (
            SELECT r.related_anime_id AS next_id FROM anime_relation r
              WHERE r.anime_id = w.node AND r.relation_type IN (${types})
            UNION
            SELECT r.anime_id FROM anime_relation r
              WHERE r.related_anime_id = w.node AND r.relation_type IN (${types})
          ) e
          JOIN anime n ON n.mal_id = e.next_id AND NOT n.is_adult
          WHERE w.depth < ${FRANCHISE_MAX_DEPTH}
        )
        SELECT DISTINCT seed, node AS reached FROM walk WHERE node IN (${list})`)
      return toComponents(
        rows.map((r) => ({ seed: Number(r.seed), reached: Number(r.reached) }))
      )
    }
    for (const ids of [
      ALL,
      [A, B, C, D, E],
      [F, ADULT, G],
      [CHAIN[0] as number, CHAIN[6] as number, CHAIN[7] as number],
      [CHAIN[1] as number, CHAIN[7] as number, BASE + 999],
    ]) {
      expect(await repo.groupByFranchise(ids)).toEqual(await former(ids))
    }
  })

  it('keeps a non-watch type as a leaf and still expands a Special seed', async () => {
    const { walkFranchise } = await import(
      '@search/repositories/anime-franchise/walk'
    )
    const { nodes } = await walkFranchise([SEED])
    expect(nodes).toContain(SPECIAL)
    expect(nodes).not.toContain(BEYOND)
    expect((await walkFranchise([SPECIAL])).nodes).toEqual(
      expect.arrayContaining([SEED, BEYOND])
    )
  })
})
