/**
 * Picks the pilot anime and query slots; writes `manifest.json` (seeded).
 *
 * Usage (repo root, env loaded). Defaults = the bandwidth-limited "lite" pilot.
 *   bun scripts/scene-index/pick.ts [--full 5] [--eps-per-full 2]
 *     [--distractors 10] [--distractor-eps 1] [--negatives 3] [--positives 20]
 *     [--neg-frames 10] [--max-episodes 30] [--hard-negatives 0] [--smoke]
 * - full: popular non-adult TV anime (12..max-episodes eps), all picks playable.
 * - distractors: next popular ones; negatives: next ones, never indexed.
 * - `--hard-negatives N`: N non-indexed anime tied to an indexed one by a
 *   franchise relation (`anime_relation`), seeded; the manifest records which.
 * - `--top N --exclude-over-episodes N (default 50)`: top-N index manifest (see `pick-top.ts`).
 * - `--smoke`: 1 full, 1 distractor, 1 negative, to a smoke manifest.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DATA_DIR, SEED, paths } from './config'
import { type Candidate, candidates, episodeNumbers } from './pick-db'
import { rng, tFraction } from './rng'
import { pickHardNegatives } from './pick-hard'
import { positiveSlots } from './pick-positives'
import { allResolve } from './pick-resolve'
import { hasSource } from './resolve-source'
import type { Manifest, PilotAnime } from './types'

if (process.argv.includes('--top')) {
  await (await import('./pick-top')).pickTop()
  process.exit(0)
}

const flag = (name: string, fallback: number): number => {
  const at = process.argv.indexOf(`--${name}`)
  return at >= 0 ? Number(process.argv[at + 1]) : fallback
}
const smoke = process.argv.includes('--smoke')
const nFull = smoke ? 1 : flag('full', 5)
const nDist = smoke ? 1 : flag('distractors', 10)
const nNeg = smoke ? 1 : flag('negatives', 3)
const nHard = smoke ? 0 : flag('hard-negatives', 0)
const epsPerFull = flag('eps-per-full', 2)
const distEps = flag('distractor-eps', 1)
const maxEps = flag('max-episodes', 30)
const POSITIVES = flag('positives', 20)
const NEG_FRAMES = flag('neg-frames', 10)

const log = (msg: string) => console.error(`[pick] ${msg}`)
const pool = await candidates(3, 600)
const taken = new Set<number>()
const full: PilotAnime[] = []
const distractors: PilotAnime[] = []
const negatives: Manifest['negatives'] = []

const entry = (c: Candidate, episodes: number[]): PilotAnime => ({
  malId: c.malId,
  title: c.title,
  members: c.members,
  episodes,
})

for (const c of pool) {
  if (full.length >= nFull) break
  if (c.episodes < 12 || c.episodes > maxEps) continue
  const all = (await episodeNumbers(c.malId)).slice(0, c.episodes)
  if (all.length < 12) continue
  // Episode 1 plus seeded later ones (full = every episode with `--eps-per-full 0`).
  const next = rng(SEED, `eps:${c.malId}`)
  const eps =
    epsPerFull === 0
      ? all
      : [
          ...new Set([
            all[0],
            ...Array.from(
              { length: epsPerFull - 1 },
              () => all[1 + Math.floor(next() * (all.length - 1))]
            ),
          ]),
        ].sort((a, b) => a - b)
  if (!(await allResolve(c.malId, eps))) {
    log(`full skip ${c.malId} ${c.title}`)
    continue
  }
  taken.add(c.malId)
  full.push(entry(c, eps))
  log(
    `full ${full.length}/${nFull} ${c.malId} ${c.title} (${eps.length} eps of ${all.length})`
  )
}

for (const c of pool) {
  if (distractors.length >= nDist && negatives.length >= nNeg) break
  if (taken.has(c.malId)) continue
  const eps = (await episodeNumbers(c.malId)).slice(0, Math.max(3, distEps))
  if (distractors.length < nDist) {
    const used = eps.slice(0, distEps)
    if (used.length < distEps || !(await allResolve(c.malId, used))) continue
    taken.add(c.malId)
    distractors.push(entry(c, used))
    log(`distractor ${distractors.length}/${nDist} ${c.malId} ${c.title}`)
  } else if (eps.length >= 2 && (await hasSource(c.malId, eps[1]))) {
    taken.add(c.malId)
    const next = rng(SEED, `neg:${c.malId}`)
    negatives.push({
      malId: c.malId,
      title: c.title,
      episode: eps[1],
      tFracs: Array.from({ length: NEG_FRAMES }, () => tFraction(next)),
    })
    log(`negative ${negatives.length}/${nNeg} ${c.malId} ${c.title}`)
  }
}

negatives.push(
  ...(await pickHardNegatives(
    [...full, ...distractors].map((a) => a.malId),
    taken,
    nHard,
    NEG_FRAMES,
    log
  ))
)
const positives = positiveSlots(full, POSITIVES)

const manifest: Manifest = {
  createdAt: new Date().toISOString(),
  seed: SEED,
  params: {
    nFull,
    nDist,
    nNeg,
    nHard,
    maxEps,
    positivesPerFull: POSITIVES,
    negFrames: NEG_FRAMES,
  },
  full,
  distractors,
  positives,
  negatives,
}
const out = smoke ? join(DATA_DIR, 'manifest-smoke.json') : paths.manifest
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify(manifest, null, 2))
log(
  `wrote ${out}: ${full.length} full, ${distractors.length} distractors, ${negatives.length} negatives, ${positives.length} positive slots`
)
process.exit(0)
