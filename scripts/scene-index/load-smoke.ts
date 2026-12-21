/**
 * Smoke test of the scene layer through the real service function: runs pilot
 * queries (positives, then negatives) with the scene layer on and trace.moe
 * off against the database in `DATABASE_URL`, and prints answer and latency.
 *
 * Usage (repo root):
 *   DATABASE_URL=... bun scripts/scene-index/load-smoke.ts --data-dir <dir>
 *     [--positives 5] [--negatives 5]
 *
 * @module scripts/scene-index/load-smoke
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { imageSearchService } from '@search/services/image-search'
import type { QueryTruth } from './types'

const flag = (name: string, fallback?: string): string | undefined => {
  const at = process.argv.indexOf(`--${name}`)
  return at >= 0 ? process.argv[at + 1] : fallback
}

const readTruths = (dir: string): QueryTruth[] =>
  readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as QueryTruth)
    .filter((t) => !t.variant)

/** Every `step`-th query, so the sample spreads over the anime. */
const spread = <T>(items: T[], n: number): T[] =>
  items
    .filter((_, i) => i % Math.max(1, Math.floor(items.length / n)) === 0)
    .slice(0, n)

const run = async (t: QueryTruth) => {
  const bytes = new Uint8Array(readFileSync(t.file))
  const started = performance.now()
  const result = await imageSearchService.searchByImage(
    { bytes },
    {
      sceneEnabled: true,
      traceMoeEnabled: false,
      llmConfigured: false,
      animeTraceEnabled: false,
      cacheGet: async () => null,
      cacheSet: async () => {},
    }
  )
  const ms = Math.round(performance.now() - started)
  const top = result.results[0]
  const at = result.scene
  console.log(
    `${t.id.padEnd(16)} truth ${t.truth ? `${t.truth.malId} ep${t.truth.episode} @${Math.round(t.truth.t)}s` : 'none'.padEnd(18)} -> ` +
      `${result.layer.padEnd(5)} ${top ? `${top.malId} ${top.title}` : '-'}` +
      `${at ? ` ep${at.episode} @${at.at}s sim ${at.similarity}` : ''}  ${ms} ms`
  )
}

const main = async () => {
  const dir = flag('data-dir') ?? process.env.SCENE_PILOT_DIR
  if (!dir) throw new Error('Pass --data-dir <dir>')
  const queries = join(dir, 'queries')
  const pos = readTruths(join(queries, 'positive')).filter(
    (t) => t.source.role === 'secondary'
  )
  const neg = readTruths(join(queries, 'negative'))
  console.log('-- positives (other-provider frames)')
  for (const t of spread(pos, Number(flag('positives', '5')))) await run(t)
  console.log('-- negatives (anime not in the index)')
  for (const t of spread(neg, Number(flag('negatives', '5')))) await run(t)
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
