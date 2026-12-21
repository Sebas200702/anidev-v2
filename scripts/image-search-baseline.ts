/**
 * Baseline of the image search cascade: per layer (hash, trace.moe, Gemini)
 * resolution, accuracy and latency on the Gemini evaluation set.
 *
 * Usage: bun scripts/image-search-baseline.ts [--set <dir>] [--limit N]
 *   [--kinds art,crop] [--out <dir>] [--no-llm] [--concurrency N]
 *
 * @remarks Calls the service in-process with no-pollution deps: no Dragonfly
 * result cache, no learned-memory writes. Prints the learned row count before
 * and after to prove it. Reads only the local `.env` database.
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { sql } from 'drizzle-orm'
import { db } from '../src/lib/db/client'
import { loadSample, parseOptions } from './image-search-baseline/options'
import { summary } from './image-search-baseline/report'
import { runImage } from './image-search-baseline/run-image'
import { pool } from './image-search-baseline/stats'

const count = async (table: string): Promise<number> => {
  const { rows } = await db.execute<{ n: string } & Record<string, unknown>>(
    sql.raw(`SELECT count(*)::text AS n FROM ${table}`)
  )
  return Number(rows[0]?.n)
}

const opts = parseOptions(process.argv.slice(2))
const items = loadSample(opts)
const learnedBefore = await count('image_search_learned_hash')
const indexSize = (
  await db.execute<{ n: string } & Record<string, unknown>>(
    sql`SELECT count(*)::text AS n FROM anime_media_hash WHERE status = 'ok'`
  )
).rows[0]?.n
console.log(
  `set=${opts.set} images=${items.length} noLlm=${opts.noLlm} out=${opts.out}`
)

const rows = await pool(items, opts.concurrency, async (item) => {
  const row = await runImage(opts.set, item, opts.noLlm)
  console.log(
    `#${item.i} ${item.kind} -> ${row.bucket} exact=${row.exact} ${row.ms}ms${row.error ? ` ERR ${row.error}` : ''}`
  )
  return row
})

const learnedAfter = await count('image_search_learned_hash')
const text = summary(rows)
const meta = {
  indexSizeOk: Number(indexSize),
  learnedBefore,
  learnedAfter,
  options: opts,
}
writeFileSync(
  join(opts.out, 'results.json'),
  JSON.stringify({ meta, rows }, null, 1)
)
writeFileSync(join(opts.out, 'summary.txt'), text)
console.log(`\n${text}`)
console.log(`\nindex size (status=ok): ${indexSize}`)
console.log(`learned rows before/after: ${learnedBefore}/${learnedAfter}`)
process.exit(0)
