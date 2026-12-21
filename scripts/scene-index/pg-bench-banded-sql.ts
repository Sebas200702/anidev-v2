/**
 * SQL of the banded (multi-index hashing) Hamming lookup benchmark. Only
 * touches tables named `scene_bench_b_*`, created and dropped here.
 *
 * @module scripts/scene-index/pg-bench-banded-sql
 *
 * @remarks
 * pHash and dHash are cut in four 16-bit bands each (`b0`-`b3` pHash,
 * `b4`-`b7` dHash, stored as generated `smallint` columns with a btree each).
 * Two hashes with combined Hamming distance <= 7 share at least one of the
 * eight bands (pigeonhole), so the candidates are the rows equal to the
 * query on any band; they are then re-ranked exactly with `bit_count`.
 */
import type { Client } from 'pg'

export const BANDS = 8

const bandExpr = (i: number): string =>
  `((((${i < 4 ? 'phash' : 'dhash'} >> ${(i % 4) * 16}) & 65535) - 32768)::smallint)`

/** Signed 16-bit band values of a (phash, dhash) pair, as the table stores them. */
export const bandValues = (phash: string, dhash: string): number[] =>
  [phash, dhash].flatMap((h) =>
    [0, 16, 32, 48].map(
      (s) => Number((BigInt(h) >> BigInt(s)) & 0xffffn) - 32768
    )
  )

export const createBandedTable = (c: Client, t: string) =>
  c.query(
    `CREATE UNLOGGED TABLE ${t} (file int, pts int, phash bigint, dhash bigint,
     ${Array.from({ length: BANDS }, (_, i) => `b${i} smallint GENERATED ALWAYS AS ${bandExpr(i)} STORED`).join(',\n     ')})`
  )

const MASK = (n: number) =>
  `((floor(random()*4294967296)::bigint & floor(random()*4294967296)::bigint) << ${n})`
const NOISE = `(${MASK(32)} | (floor(random()*4294967296)::bigint & floor(random()*4294967296)::bigint))`

/**
 * Grows `t` to `target` rows from `base`: copies get new file ids and a
 * random ~25 % bit-noise mask on each hash, so they are NOT near-duplicates
 * (combined distance ~32) and add no artificial band collisions beyond the
 * real marginal distribution. First copy is the pilot data, unperturbed.
 */
export const growFar = async (
  c: Client,
  t: string,
  base: string,
  baseRows: number,
  target: number
): Promise<number> => {
  let have = Number((await c.query(`SELECT count(*) FROM ${t}`)).rows[0].count)
  await c.query('SELECT setseed(0.42)')
  if (have === 0) {
    const first = Math.min(baseRows, target)
    await c.query(
      `INSERT INTO ${t} (file, pts, phash, dhash) SELECT file, pts, phash, dhash FROM ${base} LIMIT ${first}`
    )
    have = first
  }
  for (let copy = Math.ceil(have / baseRows); have < target; copy++) {
    const need = Math.min(baseRows, target - have)
    await c.query(
      `INSERT INTO ${t} (file, pts, phash, dhash)
       SELECT file + ${copy} * 1000, pts, phash # ${NOISE}, dhash # ${NOISE}
       FROM ${base} LIMIT ${need}`
    )
    have += need
  }
  return have
}

export const dropIndexes = async (c: Client, t: string) => {
  for (let i = 0; i < BANDS; i++)
    await c.query(`DROP INDEX IF EXISTS ${t}_b${i}`)
}

/** Builds the eight band indexes; returns the wall time in seconds. */
export const buildIndexes = async (c: Client, t: string): Promise<number> => {
  await c.query(`SET maintenance_work_mem = '768MB'`)
  const t0 = performance.now()
  for (let i = 0; i < BANDS; i++)
    await c.query(`CREATE INDEX ${t}_b${i} ON ${t} (b${i})`)
  return (performance.now() - t0) / 1000
}

export const indexBytes = async (c: Client, t: string): Promise<number> =>
  Number(
    (
      await c.query(
        `SELECT coalesce(sum(pg_relation_size(indexrelid)),0) s FROM pg_index WHERE indrelid = '${t}'::regclass`
      )
    ).rows[0].s
  )

const WHERE = Array.from({ length: BANDS }, (_, i) => `b${i} = $${i + 3}`).join(
  ' OR '
)
const RANK = `bit_count((phash # $1::bigint)::bit(64)) + bit_count((dhash # $2::bigint)::bit(64))`

/** Exact full scan, deterministic order. */
export const fullSql = (t: string, limit: number) =>
  `SELECT file, pts, ${RANK} AS d FROM ${t} ORDER BY d, file, pts LIMIT ${limit}`
/** Candidates on any band, exact re-rank, same order. */
export const bandedSql = (t: string, limit: number) =>
  `SELECT file, pts, ${RANK} AS d FROM ${t} WHERE ${WHERE} ORDER BY d, file, pts LIMIT ${limit}`
export const countSql = (t: string) =>
  `SELECT count(*) n FROM ${t} WHERE (${WHERE}) AND $1::bigint IS NOT NULL AND $2::bigint IS NOT NULL`

export type HashQuery = [string, string]
/** Parameters of the banded statements: hashes then the eight band values. */
export const bandedParams = ([p, d]: HashQuery): (string | number)[] => [
  p,
  d,
  ...bandValues(p, d),
]
