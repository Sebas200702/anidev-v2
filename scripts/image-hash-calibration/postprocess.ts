/**
 * Post-processes `results.json` against the (still growing) local index:
 * drops negatives whose own row got indexed meanwhile (self hits), classifies
 * each false positive / wrong hit as byte-identical re-host or not, and
 * recomputes the sweep over the clean negatives.
 *
 * Usage: bun scripts/image-hash-calibration/postprocess.ts <scratch-dir>
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { cliPath } from '@scripts/lib/safe-path'
import { sql } from 'drizzle-orm'
import { db } from '../../src/lib/db/client'
import { decideOffline, sweepRow } from './sweep'
import type { QueryResult } from './types'

const dir = cliPath(process.argv[2])
const results: QueryResult[] = JSON.parse(
  readFileSync(join(dir, 'results.json'), 'utf8')
).results

const selfRows = await db.execute<{ src: string }>(sql`
  SELECT src FROM anime_media_hash WHERE status = 'ok' AND src = ANY(${sql.raw(
    `ARRAY[${[...new Set(results.filter((r) => r.group !== 'positive').map((r) => r.src))].map((s) => `'${s.replace(/'/g, "''")}'`).join(',')}]::text[]`
  )})`)
const selfIndexed = new Set(selfRows.rows.map((r) => r.src))
const clean = results.filter(
  (r) => r.group === 'positive' || !selfIndexed.has(r.src)
)

const rowInfo = async (mediaId: number) => {
  const { rows } = await db.execute<{ sha256: string; src: string }>(
    sql`SELECT sha256, src FROM anime_media_hash WHERE media_id = ${mediaId}`
  )
  return rows[0]
}
const explain = async (r: QueryResult) => {
  const best = r.rows[0]
  const info = best ? await rowInfo(best.mediaId) : undefined
  return {
    variant: r.variant,
    group: r.group,
    src: r.src,
    ownAnime: r.trueAnime,
    hitAnime: r.hitAnime,
    phash: best?.phashDistance,
    dhash: best?.dhashDistance,
    hitSrc: info?.src,
    byteIdentical: info ? info.sha256 === r.sha256 : null,
  }
}

const CORE = new Set([
  'identical',
  'jpeg-q50',
  'resize-50%',
  'resize-200%',
  'png',
  'brightness+15%',
  'contrast+20%',
  'watermark-5%',
  'subtitle-band-12%',
])
const sweepAll = (rs: QueryResult[]) =>
  [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].flatMap((p) =>
    [p + 2, 64].map((d) => sweepRow(rs, { phash: p, dhash: d }))
  )
/** Wrong-anime positives at the loosest rule, with their best distances. */
const wrongList = (rs: QueryResult[]) =>
  rs
    .filter((r) => r.group === 'positive' && r.matchType !== 'exact_match')
    .filter((r) => {
      const a = decideOffline(r.rows, { phash: 14, dhash: 64 })
      return a !== null && a !== r.trueAnime
    })
    .map((r) => ({
      variant: r.variant,
      phash: r.rows[0].phashDistance,
      dhash: r.rows[0].dhashDistance,
    }))

const hits = clean.filter(
  (r) =>
    r.hitAnime !== null &&
    (r.group !== 'positive' || r.hitAnime !== r.trueAnime)
)
const negs = clean.filter((r) => r.group !== 'positive')
const out = {
  negativesTotal: negs.length,
  selfIndexedDropped:
    results.filter((r) => r.group !== 'positive').length - negs.length,
  perGroup: ['neg-episode', 'neg-other'].map((g) => ({
    group: g,
    n: negs.filter((r) => r.group === g).length,
  })),
  falsePositivesAndWrongHits: await Promise.all(hits.map(explain)),
  sweep: sweepAll(clean),
  sweepCore: sweepAll(
    clean.filter((r) => r.group !== 'positive' || CORE.has(r.variant))
  ),
  wrongByThreshold: wrongList(clean),
}
writeFileSync(join(dir, 'postprocess.json'), JSON.stringify(out, null, 1))
console.log('postprocess done')
process.exit(0)
