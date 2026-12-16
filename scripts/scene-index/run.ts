/**
 * Indexes the pilot manifest: fingerprints of a window per episode plus
 * query frames. Bandwidth-limited: only a window of each episode is fetched.
 *
 * Usage (repo root, env loaded, dev server up):
 *   bun scripts/scene-index/run.ts [--manifest path] [--window-min 8]
 *     [--max-mb 600] [--max-episodes N] [--neg-frames N] [--no-negatives]
 *     [--shard k/n] [--decode all|keyframe|sample:N] [--hwaccel vaapi]
 *   Env: SCENE_PILOT_DIR, CONCURRENCY (2), FFMPEG_THREADS (1), SCENE_SEED,
 *   WINDOW_MIN, MAX_MB, SEGMENT_CONCURRENCY (4), SHARD, DECODE, HWACCEL (as flags).
 *
 * Sharding: start n processes with `--shard 0/n` .. `--shard n-1/n`; shard k
 * takes the tasks whose index in the full task list is `index % n === k`.
 * Shards write disjoint episode/query files; `skipped.log` is shared
 * (append-only lines). Segment and playback-API pacing are multiplied by n so
 * the shards together respect the proxy caps, and `--max-mb` is divided by n
 * (each shard budgets its own downloads).
 *
 * Dev server prerequisites (it signs and proxies the streams; set these only
 * for the process, never commit them):
 *   PROVIDER_SERVICE_URL=<scraper /v1/resolve host>  REDIS_URL=redis://localhost:6379
 *   STREAM_SIGNING_SECRET=<any random string>        (then `bun run dev`)
 *
 * Resumable: finished episodes (JSON sidecar) are skipped, existing query
 * JPEGs are kept; reaching `--max-mb` stops cleanly, rerun to continue.
 * Episodes without a playable source go to `$SCENE_PILOT_DIR/skipped.log`.
 */
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { CONCURRENCY, MAX_MB, SHARD, WINDOW_MIN, paths } from './config'
import { BudgetError, budget } from './hls'
import { indexEpisode } from './index-episode'
import { readSidecar } from './throughput-job'
import { durationOf, saveNegative } from './queries'
import { resolveSources } from './resolve-source'
import { runSummary, selectShard } from './run-shard'
import type { EpisodeSidecar, Manifest } from './types'

const arg = (name: string): string | undefined => {
  const at = process.argv.indexOf(`--${name}`)
  return at >= 0 ? process.argv[at + 1] : undefined
}
const manifest: Manifest = JSON.parse(
  readFileSync(arg('manifest') ?? paths.manifest, 'utf8')
)
const maxEps = Number(arg('max-episodes') ?? Number.POSITIVE_INFINITY)
const negFrames = Number(arg('neg-frames') ?? Number.POSITIVE_INFINITY)
const windowSec = Number(arg('window-min') ?? WINDOW_MIN) * 60
budget.limitBytes = (Number(arg('max-mb') ?? MAX_MB) * 1024 * 1024) / SHARD.n

const results: EpisodeSidecar[] = []
const failures: string[] = []
let stopped = false

const skip = (why: string) => {
  mkdirSync(dirname(paths.skipped), { recursive: true })
  appendFileSync(paths.skipped, `${new Date().toISOString()} ${why}\n`)
  console.error(`[skip] ${why}`)
}
const mb = (b: number) => (b / 1048576).toFixed(1)

const guard = async (label: string, work: () => Promise<void>) => {
  try {
    await work()
  } catch (e) {
    if (e instanceof BudgetError) stopped = true
    else failures.push(`${label}: ${(e as Error).message}`)
    console.error(
      `[${stopped ? 'budget' : 'fail'}] ${label}: ${(e as Error).message}`
    )
  }
}

const episodeTask =
  (malId: number, ep: number, kind: 'full' | 'distractor') => async () => {
    const label = `${malId} ep${ep}`
    if (readSidecar(malId, ep)) return console.error(`[have] ${label}`)
    const sources = await resolveSources(malId, ep)
    if (!sources) return skip(`${label}: no playable source`)
    await guard(label, async () => {
      const slots = manifest.positives
        .map((slot, n) => ({ slot, n }))
        .filter(({ slot }) => slot.malId === malId && slot.episode === ep)
      const side = await indexEpisode({
        malId,
        ep,
        kind,
        ...sources,
        primary: sources.primary,
        slots,
        windowSec,
      })
      results.push(side)
      console.error(
        `[done] ${label} ${side.provider} ${side.variantHeight}p window ${side.windowSec.toFixed(0)}s ` +
          `${side.framesDecoded}->${side.framesKept} frames ${mb(side.networkBytes)} MB ${(side.wallMs / 1000).toFixed(0)}s`
      )
    })
  }

const negativeTask = (n: Manifest['negatives'][number]) => async () => {
  const sources = await resolveSources(n.malId, n.episode)
  if (!sources)
    return skip(`negative ${n.malId} ep${n.episode}: no playable source`)
  await guard(`negative ${n.malId}`, async () => {
    const dur = await durationOf(sources.primary)
    for (const [i, f] of n.tFracs.slice(0, negFrames).entries())
      await saveNegative(
        n.malId,
        n.episode,
        i,
        Math.round(f * dur * 1000) / 1000,
        sources.primary,
        n.hard
          ? { hard: true, relatedTo: (n.relatedTo ?? []).map((r) => r.malId) }
          : { hard: false, relatedTo: [] }
      )
    console.error(`[neg] ${n.malId} ep${n.episode}`)
  })
}

const allTasks = [
  ...manifest.full.flatMap((a) =>
    a.episodes.slice(0, maxEps).map((ep) => episodeTask(a.malId, ep, 'full'))
  ),
  ...manifest.distractors.flatMap((a) =>
    a.episodes.map((ep) => episodeTask(a.malId, ep, 'distractor'))
  ),
  ...(process.argv.includes('--no-negatives')
    ? []
    : manifest.negatives.map(negativeTask)),
]
const tasks = selectShard(allTasks, SHARD)
const started = Date.now()
const queue = [...tasks]
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    for (let t = queue.shift(); t && !stopped; t = queue.shift()) await t()
  })
)
console.log(
  runSummary({
    results,
    tasks: tasks.length,
    budgetReached: stopped,
    startedAt: started,
    failures,
  })
)
process.exit(failures.length ? 1 : 0)
