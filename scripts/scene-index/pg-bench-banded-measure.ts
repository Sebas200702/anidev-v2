/**
 * Measurements of the banded lookup against the full scan: latency (cold
 * sessions, warm), candidate counts and recall.
 *
 * @module scripts/scene-index/pg-bench-banded-measure
 */
import { percentile } from '@lib/scene-fingerprint'
import type { Client } from 'pg'
import {
  bandedParams,
  bandedSql,
  countSql,
  fullSql,
  type HashQuery,
} from './pg-bench-banded-sql'
import type { BandedRecall } from './pg-bench-banded-types'
import { connect } from './pg-bench-sql'
import type { Latency } from './pg-bench-types'

interface Hit {
  file: number
  pts: number
  d: number
}

const stat = (ms: number[]): Latency => ({
  n: ms.length,
  p50: percentile(ms, 50),
  p95: percentile(ms, 95),
})

const run = async (c: Client, sql: string, params: (string | number)[]) =>
  (await c.query(sql, params)).rows as Hit[]

const timed = async (c: Client, sql: string, params: (string | number)[]) => {
  const t0 = performance.now()
  await c.query(sql, params)
  return performance.now() - t0
}

/** Cold (first query of fresh sessions, page cache kept) and warm latency. */
export const latency = async (
  sql: string,
  params: (string | number)[][],
  coldSessions = 5
): Promise<{ cold: Latency; warm: Latency }> => {
  const cold: number[] = []
  for (let i = 0; i < coldSessions; i++) {
    const c = await connect()
    cold.push(await timed(c, sql, params[i % params.length]))
    await c.end()
  }
  const c = await connect()
  for (const p of params.slice(0, 2)) await timed(c, sql, p)
  const warm: number[] = []
  for (const p of params) warm.push(await timed(c, sql, p))
  await c.end()
  return { cold: stat(cold), warm: stat(warm) }
}

/** Candidate rows per query (rows sharing at least one band). */
export const candidateCounts = async (
  c: Client,
  t: string,
  queries: HashQuery[]
): Promise<{ p50: number; p95: number; max: number }> => {
  const n: number[] = []
  for (const q of queries)
    n.push(Number((await c.query(countSql(t), bandedParams(q))).rows[0].n))
  return {
    p50: percentile(n, 50),
    p95: percentile(n, 95),
    max: Math.max(...n),
  }
}

/** True when the banded statement plans as bitmap scans of the band indexes. */
export const usesBitmap = async (c: Client, t: string, q: HashQuery) => {
  const plan = await c.query(`EXPLAIN ${bandedSql(t, 1000)}`, bandedParams(q))
  return plan.rows.some((r) => String(r['QUERY PLAN']).includes('Bitmap'))
}

/** Banded vs full-scan answers (top 10, same order) over the sampled queries. */
export const recall = async (
  c: Client,
  t: string,
  queries: HashQuery[]
): Promise<BandedRecall> => {
  const out: BandedRecall = {
    n: queries.length,
    at1: 0,
    at10: 0,
    nGuaranteed: 0,
    at1Guaranteed: 0,
    at10Guaranteed: 0,
  }
  for (const q of queries) {
    const full = await run(c, fullSql(t, 10), q)
    const banded = await run(c, bandedSql(t, 10), bandedParams(q))
    const hit1 = banded[0]?.d === full[0].d ? 1 : 0
    const ids = new Set(banded.map((h) => `${h.file}:${h.pts}`))
    const hit10 =
      full.filter((h) => ids.has(`${h.file}:${h.pts}`)).length / full.length
    out.at1 += hit1
    out.at10 += hit10
    if (full[0].d <= 7) {
      out.nGuaranteed++
      out.at1Guaranteed += hit1
      out.at10Guaranteed += hit10
    }
  }
  const share = (v: number, n: number) => (n ? v / n : 0)
  return {
    ...out,
    at1: share(out.at1, out.n),
    at10: share(out.at10, out.n),
    at1Guaranteed: share(out.at1Guaranteed, out.nGuaranteed),
    at10Guaranteed: share(out.at10Guaranteed, out.nGuaranteed),
  }
}
