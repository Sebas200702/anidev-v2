/**
 * Source availability of the catalog: samples random non-adult anime and asks
 * the playback API (paced: 60 req/min per IP) whether episode 1 has a usable
 * HLS/mp4 source, with one `?refresh=1` when the first answer is empty.
 * Also prints catalog totals (episode rows, minutes of video).
 *
 * Usage (env loaded, dev server + scraper up, no other indexer running):
 *   bun scripts/scene-index/throughput-avail.ts <out.json> [n=200]
 *
 * @module scripts/scene-index/throughput-avail
 */
import { writeFileSync } from 'node:fs'
import { cliPath } from '@scripts/lib/safe-path'
import { db } from '@lib/db/client'
import { sql } from 'drizzle-orm'
import { APP_URL } from './config'
import { usable } from './resolve-source'

const out = cliPath(process.argv[2])
const n = Number(process.argv[3] ?? 200)
if (!out) throw new Error('usage: throughput-avail.ts <out.json> [n]')
type Row = Record<string, unknown>
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
let next = 0
const get = async (path: string): Promise<unknown> => {
  for (let i = 0; i < 6; i++) {
    const at = Math.max(Date.now(), next)
    next = at + 1100
    await sleep(at - Date.now())
    const res = await fetch(`${APP_URL}${path}`, {
      signal: AbortSignal.timeout(90_000),
    }).catch(() => null)
    if (res?.status === 429) {
      await sleep(20_000)
      continue
    }
    return res?.ok ? res.json() : null
  }
  return null
}
const sources = async (id: number) => {
  const body = (await get(`/api/anime/${id}/episodes/1/playback`)) as {
    data?: { playback?: { sub?: Parameters<typeof usable>[0] } }
  } | null
  return usable(body?.data?.playback?.sub ?? [])
}

/** Minutes of one episode from MAL text ("24 min per ep", "1 hr 30 min"). */
const MIN = sql`coalesce(
  (substring(a.duration from '(\\d+) hr'))::int * 60, 0)
  + coalesce((substring(a.duration from '(\\d+) min'))::int, 0)`

const totals = await db.execute<Row>(sql`
  SELECT count(*)::int AS anime, sum(c)::int AS eps,
    sum(c * (${MIN}))::bigint AS minutes,
    count(*) filter (where a.duration is null or ${MIN} = 0)::int AS no_dur
  FROM anime a JOIN LATERAL (SELECT count(*) AS c FROM episode e
    WHERE e.anime_id = a.mal_id AND e.number > 0) x ON c > 0
  WHERE NOT a.is_adult`)
console.log('catalog', totals.rows[0])

const sample = await db.execute<Row>(sql`
  SELECT a.mal_id, a.members, a.type, (${MIN})::int AS min,
    (SELECT count(*) FROM episode e WHERE e.anime_id = a.mal_id AND e.number > 0)::int AS eps
  FROM anime a
  WHERE NOT a.is_adult AND EXISTS (SELECT 1 FROM episode e
    WHERE e.anime_id = a.mal_id AND e.number = 1)
  ORDER BY md5(a.mal_id::text || 'avail-1') LIMIT ${n}`)

const results: Row[] = []
for (const r of sample.rows) {
  const id = Number(r.mal_id)
  let list = await sources(id)
  const cached = list.length > 0
  if (!cached) {
    await get(`/api/anime/${id}/episodes/1?refresh=1`)
    for (let i = 0; i < 5 && list.length === 0; i++) {
      await sleep(2000)
      list = await sources(id)
    }
  }
  results.push({
    ...r,
    cached,
    available: list.length > 0,
    providers: [...new Set(list.map((s) => s.provider))],
  })
  let state = 'none'
  if (cached) state = 'cached'
  else if (list.length) state = 'refreshed'
  console.error(`${results.length}/${sample.rows.length} ${id} ${state}`)
}
writeFileSync(out, JSON.stringify({ totals: totals.rows[0], results }, null, 1))
const ok = results.filter((x) => x.available).length
console.log(
  `available ${ok}/${results.length}; cached ${results.filter((x) => x.cached).length}`
)
process.exit(0)
