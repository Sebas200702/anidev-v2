/**
 * S28 (d) server-cost bench of the random spot-check: for already indexed
 * episodes, fetch only the HLS segments covering k random stored timestamps,
 * decode and hash those frames, compare with the stored hashes.
 *
 * Usage (repo root; app on SCENE_APP_URL, DATABASE_URL, REDIS_URL set):
 *   bun scripts/scene-index/spot-check-bench.ts --direct --episodes 10 --k 5 --seed 1
 *
 * Writes `$SCENE_PILOT_DIR/spot-check-bench.json`.
 *
 * @module scripts/scene-index/spot-check-bench
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Client } from 'pg'
import { DATA_DIR } from './config'
import { rng } from './rng'
import {
  episodeFrames,
  episodeSource,
  indexedEpisodes,
  spreadAnime,
} from './spot-check-db'
import { aggregate, type EpisodeResult, totalMs } from './spot-check-aggregate'
import { checkEpisode } from './spot-check-run'

/** Scene layer threshold (`SCENE_MAX_DISTANCE`, docs/research/scene-index-pilot-100.md). */
const MAX_DISTANCE = 12

const flag = (name: string, d: number): number => {
  const at = process.argv.indexOf(`--${name}`)
  return at >= 0 ? Number(process.argv[at + 1]) : d
}

const row = (r: EpisodeResult) =>
  `${String(r.malId).padStart(6)} ep${String(r.ep).padEnd(3)} ` +
  `${(totalMs(r) / 1000).toFixed(1).padStart(6)}s ` +
  `res ${(r.resolveMs / 1000).toFixed(1)} dl ${(r.downloadMs / 1000).toFixed(1)} ` +
  `dec ${(r.decodeMs / 1000).toFixed(1)} hash ${(r.hashMs / 1000).toFixed(2)} | ` +
  `${(r.bytes / 1e6).toFixed(1).padStart(6)} MB ${r.segments} seg | ${r.sameSource ? 'same' : 'OTHER'} | ${r.distances.map((d) => d ?? '-').join(',')}`

const main = async () => {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('set DATABASE_URL')
  const wanted = flag('episodes', 10)
  const k = flag('k', 5)
  const seed = flag('seed', 1)
  const next = rng(seed, 'spot-check')
  const c = new Client({ connectionString: url })
  await c.connect()
  const results: EpisodeResult[] = []
  try {
    const order = spreadAnime(await indexedEpisodes(c), next)
    for (const e of order.slice(0, wanted * 4)) {
      if (results.length >= wanted) break
      try {
        const stored = await episodeFrames(c, e)
        const r = await checkEpisode(
          e.animeId,
          e.episode,
          stored,
          await episodeSource(c, e),
          k,
          next
        )
        results.push(r)
        console.log(row(r))
      } catch (err) {
        console.error(
          `skip ${e.animeId} ep${e.episode}: ${(err as Error).message}`
        )
      }
    }
  } finally {
    await c.end()
  }
  const agg = aggregate(results, MAX_DISTANCE)
  console.log(JSON.stringify(agg, null, 2))
  const out = join(DATA_DIR, 'spot-check-bench.json')
  writeFileSync(
    out,
    JSON.stringify({ k, seed, results, aggregate: agg }, null, 2)
  )
  console.log(`wrote ${out}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
