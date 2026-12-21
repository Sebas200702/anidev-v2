/**
 * Indexes the pilot manifest: fingerprints of a window per episode plus
 * query frames. Bandwidth-limited: only a window of each episode is fetched.
 *
 * Usage (repo root, env loaded, dev server up):
 *   bun scripts/scene-index/run.ts [--manifest path] [--window-min 8|0=full episode]
 *     [--max-mb 600] [--max-episodes N] [--neg-frames N] [--no-negatives]
 *     [--shard k/n] [--decode all|keyframe|sample:N] [--hwaccel vaapi] [--no-aniskip]
 *   Env: SCENE_PILOT_DIR, CONCURRENCY (2), FFMPEG_THREADS (1), SCENE_SEED,
 *   WINDOW_MIN, MAX_MB, SEGMENT_CONCURRENCY (4), SHARD, DECODE, HWACCEL (as flags).
 *
 * Op/ed (S22): on whole HLS episodes the AniSkip op/ed intervals are probed
 * against the themes already indexed for the anime (`<dir>/oped/<malId>.json`);
 * a known theme's segments are not downloaded, a new theme is indexed once and
 * tagged in the sidecar. The dev server must serve
 * `/api/anime/:malId/episodes/:n/skip-times`. `--no-aniskip` indexes whole.
 *
 * Sharding: start n processes `--shard 0/n` .. `--shard n-1/n`; shard k takes
 * tasks whose index in the full list is `index % n === k`. Shards write
 * disjoint files (`skipped.log` is append-only). Segment and playback-API
 * pacing are multiplied by n (proxy caps) and `--max-mb` is divided by n.
 *
 * Dev server (signs and proxies the streams; env set only for the process):
 *   PROVIDER_SERVICE_URL, REDIS_URL=redis://localhost:6379, STREAM_SIGNING_SECRET
 *
 * Top-N manifests (`pick.ts --top`): whole episodes (default `--window-min 0`)
 * and no `--max-mb` cap unless given. A failing episode is logged and the shard
 * continues; each finished task prints a `[progress]` line (done/total, ETA).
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
import { resolveSources } from './resolve-source'
import { negativeTask } from './run-negative'
import { progress } from './run-progress'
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
// Top-N manifests (pick --top): whole episodes and no data cap unless given.
const topMode = manifest.params.top !== undefined
// `--window-min 0` indexes the whole episode.
const windowSec = Number(arg('window-min') ?? (topMode ? 0 : WINDOW_MIN)) * 60
const maxMb = arg('max-mb') ?? (topMode ? undefined : String(MAX_MB))
budget.limitBytes =
  maxMb === undefined
    ? Number.POSITIVE_INFINITY
    : (Number(maxMb) * 1024 * 1024) / SHARD.n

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
    if (readSidecar(malId, ep)) {
      console.error(`[have] ${label}`)
      return false
    }
    const sources = await resolveSources(malId, ep)
    if (!sources) {
      skip(`${label}: no playable source`)
      return true
    }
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
    return true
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
    : manifest.negatives.map(negativeTask(negFrames, guard, skip))),
]
const tasks = selectShard(allTasks, SHARD)
const started = Date.now()
const queue = [...tasks]
const prog = progress(tasks.length, started)
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    for (let t = queue.shift(); t && !stopped; t = queue.shift()) {
      let worked = true
      try {
        worked = await t()
      } catch (e) {
        // A failing episode never stops the shard: log it and move on.
        failures.push(`task: ${(e as Error).message}`)
        console.error(`[fail] task: ${(e as Error).message}`)
      }
      prog.tick(worked)
    }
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
