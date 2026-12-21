/**
 * Top-N manifest: the N most popular non-adult anime, long series dropped.
 *
 * Usage (repo root, env loaded):
 *   bun scripts/scene-index/pick.ts --top 500 --exclude-over-episodes 50
 *     [--positives 4] [--hard-negatives 30] [--negatives 30] [--neg-frames 10]
 *     [--dry-run]
 * Every episode of each kept anime is a task (episode rows, else 1..episodes).
 * Anime with more than N episodes are dropped, not backfilled, and stay allowed negatives.
 * Availability is resolved lazily by `run.ts` (unavailable episodes are logged).
 * `--dry-run` prints the summary and writes nothing.
 *
 * @module scripts/scene-index/pick-top
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { SEED, paths } from './config'
import { pickHardNegatives } from './pick-hard'
import { positiveSlots } from './pick-positives'
import { episodeMap, topByMembers } from './pick-top-db'
import { pickRandomNegatives } from './pick-top-neg'
import type { DroppedAnime, TopManifest } from './pick-top-types'
import type { PilotAnime } from './types'

const DEFAULT_MINUTES = 24

const flag = (name: string, fallback: number): number => {
  const at = process.argv.indexOf(`--${name}`)
  return at >= 0 ? Number(process.argv[at + 1]) : fallback
}
const log = (msg: string) => console.error(`[pick] ${msg}`)

export const pickTop = async (): Promise<void> => {
  const top = flag('top', 500)
  const cap = flag('exclude-over-episodes', 50)
  const frames = flag('neg-frames', 10)
  const ranked = await topByMembers(top)
  const rows = await episodeMap(ranked.map((c) => c.malId))
  const full: PilotAnime[] = []
  const dropped: DroppedAnime[] = []
  const empty: DroppedAnime[] = []
  let minutes = 0
  for (const c of ranked) {
    const info = { malId: c.malId, title: c.title, episodes: c.episodes }
    if (c.episodes > cap) {
      dropped.push(info)
      continue
    }
    const eps = rows.get(c.malId)
    const episodes = eps?.length
      ? eps
      : Array.from({ length: c.episodes }, (_, i) => i + 1)
    if (episodes.length === 0) {
      empty.push(info)
      continue
    }
    full.push({
      malId: c.malId,
      title: c.title,
      members: c.members,
      episodes,
    })
    minutes += episodes.length * (c.minutes ?? DEFAULT_MINUTES)
  }
  const totalEpisodes = full.reduce((s, a) => s + a.episodes.length, 0)
  console.log(
    [
      `kept anime: ${full.length} of top ${top} (excluded over ${cap} episodes)`,
      `dropped long series (${dropped.length}): ${dropped.map((d) => `${d.title} [${d.malId}] ${d.episodes} eps`).join('; ')}`,
      `no episodes (${empty.length}): ${empty.map((d) => `${d.title} [${d.malId}]`).join('; ')}`,
      `total episodes: ${totalEpisodes}`,
      `estimated video: ${Math.round(minutes)} min (${(minutes / 60).toFixed(0)} h; anime.duration, else ${DEFAULT_MINUTES} min)`,
    ].join('\n')
  )
  if (process.argv.includes('--dry-run')) return

  const taken = new Set(full.map((a) => a.malId))
  const droppedRows = ranked.filter((c) => c.episodes > cap)
  const negatives = [
    ...(await pickRandomNegatives(
      top,
      droppedRows,
      taken,
      flag('negatives', 30),
      frames,
      log
    )),
    ...(await pickHardNegatives(
      full.map((a) => a.malId),
      taken,
      flag('hard-negatives', 30),
      frames,
      log
    )),
  ]
  const manifest: TopManifest = {
    createdAt: new Date().toISOString(),
    seed: SEED,
    params: {
      top,
      excludeOverEpisodes: cap,
      positivesPerFull: flag('positives', 4),
      negFrames: frames,
    },
    full,
    distractors: [],
    positives: positiveSlots(full, flag('positives', 4)),
    negatives,
    dropped,
    empty,
    totalEpisodes,
    estimatedMinutes: Math.round(minutes),
  }
  mkdirSync(dirname(paths.manifest), { recursive: true })
  writeFileSync(paths.manifest, JSON.stringify(manifest, null, 2))
  log(
    `wrote ${paths.manifest}: ${full.length} anime, ${totalEpisodes} episodes, ${manifest.positives.length} positive slots, ${negatives.length} negatives`
  )
}
