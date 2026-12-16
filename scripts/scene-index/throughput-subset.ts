/**
 * Picks the throughput test episodes from the pilot index (a mix of heights
 * and providers, preferring episodes that carry positive queries) and writes
 * a manifest for `run.ts` (no positives, no negatives: pure indexing).
 *
 * Usage: `SCENE_PILOT_DIR=<pilot> bun scripts/scene-index/throughput-subset.ts <out.json> [n=12]`
 *
 * @module scripts/scene-index/throughput-subset
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { DATA_DIR, paths } from './config'
import { rng } from './rng'
import type { EpisodeSidecar, Manifest } from './types'

const out = process.argv[2]
const n = Number(process.argv[3] ?? 12)
if (!out) throw new Error('usage: throughput-subset.ts <out.json> [n]')

const manifest: Manifest = JSON.parse(readFileSync(paths.manifest, 'utf8'))
const withPositives = new Set(
  manifest.positives.map((p) => `${p.malId}:${p.episode}`)
)
const sidecars: EpisodeSidecar[] = []
const root = join(DATA_DIR, 'index')
for (const mal of readdirSync(root))
  for (const f of readdirSync(join(root, mal)))
    if (f.endsWith('.json'))
      sidecars.push(JSON.parse(readFileSync(join(root, mal, f), 'utf8')))

// One episode per (height, provider) bucket first, then fill by seeded order.
const rand = rng(7, 'throughput-subset')
const pool = sidecars
  .filter((s) => withPositives.has(`${s.malId}:${s.episode}`))
  .map((s) => ({ s, k: rand() }))
  .sort((a, b) => a.k - b.k)
  .map((x) => x.s)
const picked: EpisodeSidecar[] = []
const seen = new Set<string>()
for (const s of pool) {
  const key = `${s.variantHeight}/${s.provider}`
  if (seen.has(key) || picked.length >= n) continue
  seen.add(key)
  picked.push(s)
}
for (const s of pool)
  if (picked.length < n && !picked.includes(s)) picked.push(s)

const byAnime = new Map<number, number[]>()
for (const s of picked)
  byAnime.set(s.malId, [...(byAnime.get(s.malId) ?? []), s.episode])
const all = [...manifest.full, ...manifest.distractors]
writeFileSync(
  out,
  JSON.stringify({
    ...manifest,
    full: all
      .filter((a) => byAnime.has(a.malId))
      .map((a) => ({ ...a, episodes: byAnime.get(a.malId) as number[] })),
    distractors: [],
    positives: [],
    negatives: [],
  })
)
for (const s of picked)
  console.log(
    `${s.malId} ep${s.episode} ${s.variantHeight}p ${s.provider} ${(s.networkBytes / 1048576).toFixed(1)} MB window ${s.windowSec.toFixed(0)}s baseline wall ${(s.wallMs / 1000).toFixed(0)}s`
  )
console.log(
  `total ${(picked.reduce((a, s) => a + s.networkBytes, 0) / 1048576).toFixed(0)} MB`
)
