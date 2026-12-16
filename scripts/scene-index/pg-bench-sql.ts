/**
 * SQL helpers of the Postgres scan benchmark. Only touches tables named
 * `scene_bench_*`, created and dropped here.
 *
 * @module scripts/scene-index/pg-bench-sql
 */
import { percentile } from '@lib/scene-fingerprint'
import { Client } from 'pg'
import type { Latency, PgRun } from './pg-bench-types'

/** A pHash+dHash row of the pilot index; hashes are signed 64-bit strings. */
export interface HashRow {
  file: number
  pts: number
  phash: string
  dhash: string
}

const SCAN = `SELECT file, pts,
  bit_count((phash # $1::bigint)::bit(64)) + bit_count((dhash # $2::bigint)::bit(64)) AS d
  FROM $T ORDER BY d LIMIT 1000`

export const connect = async (workers?: number): Promise<Client> => {
  const c = new Client({ connectionString: process.env.DATABASE_URL })
  await c.connect()
  await c.query('SET statement_timeout = 0')
  if (workers !== undefined)
    await c.query(`SET max_parallel_workers_per_gather = ${workers}`)
  return c
}

/** Drops every `scene_bench_*` table (leftovers of an interrupted run). */
export const dropBench = async (c: Client): Promise<void> => {
  const { rows } = await c.query(
    `SELECT tablename FROM pg_tables WHERE tablename LIKE 'scene\\_bench\\_%'`
  )
  for (const r of rows) await c.query(`DROP TABLE IF EXISTS ${r.tablename}`)
}

export const createTable = (c: Client, t: string) =>
  c.query(
    `CREATE UNLOGGED TABLE ${t} (file int, pts int, phash bigint, dhash bigint)`
  )

/** Inserts the pilot rows (batched unnest). */
export const loadRows = async (c: Client, t: string, rows: HashRow[]) => {
  for (let i = 0; i < rows.length; i += 20000) {
    const b = rows.slice(i, i + 20000)
    await c.query(
      `INSERT INTO ${t} SELECT * FROM unnest($1::int[], $2::int[], $3::bigint[], $4::bigint[])`,
      [
        b.map((r) => r.file),
        b.map((r) => r.pts),
        b.map((r) => r.phash),
        b.map((r) => r.dhash),
      ]
    )
  }
}

/**
 * Grows `t` to `target` rows from the `base` table: each copy gets new file
 * ids and 1-2 random bit flips per hash (so it is a near-duplicate, not a
 * repeat). Returns the resulting row count.
 */
export const growTo = async (
  c: Client,
  t: string,
  base: string,
  baseRows: number,
  target: number
): Promise<number> => {
  const flip = `(1::bigint << floor(random()*64)::int) # (1::bigint << floor(random()*64)::int)`
  let have = Number((await c.query(`SELECT count(*) FROM ${t}`)).rows[0].count)
  await c.query('SELECT setseed(0.42)')
  if (have === 0) {
    // First copy is the pilot data itself, unperturbed.
    const first = Math.min(baseRows, target)
    await c.query(`INSERT INTO ${t} SELECT * FROM ${base} LIMIT ${first}`)
    have = first
  }
  for (let copy = Math.ceil(have / baseRows); have < target; copy++) {
    const need = Math.min(baseRows, target - have)
    await c.query(
      `INSERT INTO ${t} SELECT file + ${copy} * 1000, pts, phash # (${flip}), dhash # (${flip})
       FROM ${base} LIMIT ${need}`
    )
    have += need
  }
  await c.query(`VACUUM ANALYZE ${t}`)
  return have
}

const stat = (ms: number[]): Latency => ({
  n: ms.length,
  p50: percentile(ms, 50),
  p95: percentile(ms, 95),
})

const timed = async (c: Client, t: string, q: [string, string]) => {
  const t0 = performance.now()
  await c.query(SCAN.replace('$T', t), q)
  return performance.now() - t0
}

/** Cold (first query of fresh sessions) and warm latency for one setting. */
export const measure = async (
  t: string,
  queries: [string, string][],
  workers: number | undefined,
  warmRuns: number,
  coldSessions: number
): Promise<PgRun> => {
  const cold: number[] = []
  for (let i = 0; i < coldSessions; i++) {
    const c = await connect(workers)
    cold.push(await timed(c, t, queries[i % queries.length]))
    await c.end()
  }
  const c = await connect(workers)
  const plan = await c.query(`EXPLAIN ${SCAN.replace('$T', t)}`, queries[0])
  const text = plan.rows.map((r) => r['QUERY PLAN']).join('\n')
  const eff = Number(
    (await c.query('SHOW max_parallel_workers_per_gather')).rows[0]
      .max_parallel_workers_per_gather
  )
  const warm: number[] = []
  for (let i = 0; i < 2; i++) await timed(c, t, queries[i % queries.length])
  for (let i = 0; i < warmRuns; i++)
    warm.push(await timed(c, t, queries[i % queries.length]))
  await c.end()
  return {
    workers: eff,
    cold: stat(cold),
    warm: stat(warm),
    parallelPlan: text.includes('Gather'),
  }
}
