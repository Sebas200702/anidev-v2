import { sql } from 'drizzle-orm'
import { imageHashRepository } from '../../src/domains/search/repositories/image-hash'
import { db } from '../../src/lib/db/client'
import { summarize, timed } from './stats'

const BENCH = 'tmp_hash_bench'
const FILLER = 'tmp_hash_bench_filler'
const run = (text: string) => db.execute(sql.raw(text))

const rand64 = () =>
  BigInt.asIntN(
    64,
    BigInt(`0x${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`)
  )

/** The exact `findNearest` SQL shape of the repository, on another table. */
const nearestSql = (table: string, phash: bigint, dhash: bigint) => `
  SELECT * FROM (
    SELECT m.id AS media_id, m.anime_id, m.media_type,
           bit_count(int8send(h.phash # ${phash}::bigint))::int AS phash_distance,
           bit_count(int8send(h.dhash # ${dhash}::bigint))::int AS dhash_distance
    FROM ${table} h
    JOIN anime_media m ON m.id = h.media_id
    JOIN anime a ON a.mal_id = m.anime_id
    WHERE h.status = 'ok' AND NOT a.is_adult
  ) t
  WHERE phash_distance <= 8
  ORDER BY phash_distance, dhash_distance, media_id
  LIMIT 10`

export const createBench = async () => {
  await run(`DROP TABLE IF EXISTS ${BENCH}`)
  await run(`CREATE TABLE ${BENCH} (LIKE anime_media_hash INCLUDING DEFAULTS)`)
  await run(`ALTER TABLE ${BENCH} ADD PRIMARY KEY (media_id)`)
  await run(`
    INSERT INTO ${BENCH} (media_id, anime_id, src, status, sha256, phash, dhash,
                          byte_size, hash_version)
    SELECT m.id, m.anime_id, m.src, 'ok', md5(m.id::text) || md5(m.src),
      ('x' || substr(md5(random()::text || m.id), 1, 16))::bit(64)::bigint,
      ('x' || substr(md5(random()::text || m.src), 1, 16))::bit(64)::bigint,
      1000, 1
    FROM anime_media m JOIN anime a ON a.mal_id = m.anime_id AND NOT a.is_adult`)
  await run(`CREATE INDEX ${BENCH}_sha256_idx ON ${BENCH} (sha256)`)
  await run(`ANALYZE ${BENCH}`)
  const r = await db.execute<{ n: string; size: string }>(
    sql.raw(
      `SELECT count(*) n, pg_size_pretty(pg_total_relation_size('${BENCH}')) size FROM ${BENCH}`
    )
  )
  return { rows: Number(r.rows[0].n), size: r.rows[0].size }
}

export const dropBench = async () => {
  await run(`DROP TABLE IF EXISTS ${BENCH}`)
  await run(`DROP TABLE IF EXISTS ${FILLER}`)
}

const query = () => nearestSql(BENCH, rand64(), rand64())

/** Rewrites a >shared_buffers filler table so bench pages are evicted. */
const evict = async () => {
  await run(`DROP TABLE IF EXISTS ${FILLER}`)
  await run(`CREATE TABLE ${FILLER} (g int, pad text)`)
  // Plain INSERT goes through shared buffers (CTAS/COPY use a small ring).
  // Chunked: the shared client has a 10 s statement timeout.
  for (let from = 1; from <= 4_000_000; from += 500_000)
    await run(`INSERT INTO ${FILLER}
      SELECT g, md5(g::text) || md5((g + 1)::text)
      FROM generate_series(${from}, ${from + 499_999}) g`)
  await run('CHECKPOINT')
}

export const benchScan = async () => {
  const cold: number[] = []
  for (let i = 0; i < 5; i++) {
    await evict()
    cold.push((await timed(() => run(query()))).ms)
  }
  await evict()
  const coldPlan = await db.execute(
    sql.raw(`EXPLAIN (ANALYZE, BUFFERS) ${query()}`)
  )
  const coldReads = coldPlan.rows
    .map((r) => String(r['QUERY PLAN']))
    .filter((l) => /Execution Time/.test(l) || /^\s*Buffers:/.test(l))
    .slice(0, 1)
    .concat(
      coldPlan.rows
        .map((r) => String(r['QUERY PLAN']))
        .filter((l) => /Execution Time/.test(l))
    )
  for (let i = 0; i < 5; i++) await run(query())
  const warm: number[] = []
  for (let i = 0; i < 60; i++) warm.push((await timed(() => run(query()))).ms)
  const plan = await db.execute(
    sql.raw(`EXPLAIN (ANALYZE, BUFFERS) ${query()}`)
  )
  const planText = plan.rows.map((r) => String(r['QUERY PLAN'])).join('\n')
  const sha = await db.execute<{ sha256: string }>(
    sql.raw(`SELECT sha256 FROM ${BENCH} ORDER BY random() LIMIT 50`)
  )
  const shaMs: number[] = []
  for (const r of sha.rows) {
    shaMs.push(
      (
        await timed(() =>
          run(`
      SELECT m.id FROM ${BENCH} h JOIN anime_media m ON m.id = h.media_id
      JOIN anime a ON a.mal_id = m.anime_id
      WHERE h.sha256 = '${r.sha256}' AND h.status = 'ok' AND NOT a.is_adult`)
        )
      ).ms
    )
  }
  return {
    coldMs: cold.map((x) => +x.toFixed(1)),
    warmMs: warm.map((x) => +x.toFixed(1)),
    cold: summarize(cold),
    coldPlans: coldReads,
    warm: summarize(warm),
    planText,
    shaBench: summarize(shaMs),
  }
}

/** Latency of the real repository exact lookups (real tables, partial index). */
export const benchExact = async () => {
  const shas = await db.execute<{ sha256: string }>(sql`
    SELECT sha256 FROM anime_media_hash WHERE status = 'ok' ORDER BY random() LIMIT 50`)
  const srcs = await db.execute<{ src: string }>(sql`
    SELECT src FROM anime_media ORDER BY random() LIMIT 50`)
  const bySha: number[] = []
  const bySrc: number[] = []
  for (const r of shas.rows)
    bySha.push(
      (await timed(() => imageHashRepository.findBySha256(r.sha256))).ms
    )
  for (const r of srcs.rows)
    bySrc.push((await timed(() => imageHashRepository.findBySrc(r.src))).ms)
  const plan = await db.execute(sql`EXPLAIN SELECT m.id FROM anime_media m
    JOIN anime a ON a.mal_id = m.anime_id WHERE m.src = 'x' AND NOT a.is_adult`)
  return {
    bySha: summarize(bySha),
    bySrc: summarize(bySrc),
    srcPlan: plan.rows.map((r) => String(r['QUERY PLAN'])).join('\n'),
  }
}
