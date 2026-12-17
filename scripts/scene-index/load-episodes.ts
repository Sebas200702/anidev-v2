/**
 * Finds and reads the episode index files the loader puts into Postgres.
 *
 * @module scripts/scene-index/load-episodes
 *
 * @remarks
 * Layout written by the indexer: `<dir>/index/<malId>/<episode>.bin` (frame
 * records) next to `<episode>.json` (sidecar, written last: it marks the
 * episode as finished). Episodes without a sidecar are still being indexed
 * and are skipped, so the loader can run while indexing continues.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { RECORD_BYTES, readFrames } from './frame-store'
import type { SegmentType } from './segment-skip'
import { type SegmentTag, segmentOf } from './segment-tags'
import type { EpisodeSidecar } from './types'

/** A finished episode on disk. */
export interface EpisodeRef {
  malId: number
  episode: number
  /** Provider the frames were decoded from. */
  source: string
  /** Frame records in the `.bin` file. */
  rows: number
  binPath: string
  /** Op/ed intervals indexed as a theme (S22); frames inside are tagged. */
  tags?: SegmentTag[]
}

/** One frame of an episode, ready for the filter and the insert. */
export interface LoadedFrame {
  animeId: number
  episode: number
  ptsMs: number
  /** Unsigned 64-bit hashes (converted to signed at insert time). */
  phash: bigint
  dhash: bigint
  source: string
  /** Color Layout descriptor, used by the flat-frame filter. */
  cl: number[]
  /** `op` / `ed` inside a tagged theme interval, else `null` (S22). */
  segment: SegmentType | null
}

const numeric = (name: string): number | null =>
  /^\d+$/.test(name) ? Number(name) : null

/** Finished episodes under `<dataDir>/index`, ordered by anime then episode. */
export const listEpisodes = (dataDir: string): EpisodeRef[] => {
  const root = join(dataDir, 'index')
  if (!existsSync(root)) return []
  const out: EpisodeRef[] = []
  for (const mal of readdirSync(root)) {
    const malId = numeric(mal)
    if (malId === null) continue
    for (const file of readdirSync(join(root, mal))) {
      if (!file.endsWith('.json')) continue
      const episode = numeric(file.slice(0, -'.json'.length))
      const binPath = join(root, mal, `${episode}.bin`)
      if (episode === null || !existsSync(binPath)) continue
      const sidecar = JSON.parse(
        readFileSync(join(root, mal, file), 'utf8')
      ) as EpisodeSidecar
      out.push({
        malId,
        episode,
        source: sidecar.provider,
        rows: Math.floor(readFileSync(binPath).length / RECORD_BYTES),
        binPath,
        ...(sidecar.tags && { tags: sidecar.tags }),
      })
    }
  }
  return out.sort((a, b) => a.malId - b.malId || a.episode - b.episode)
}

/** Reads every frame record of one episode. */
export const readEpisode = (ref: EpisodeRef): LoadedFrame[] =>
  readFrames(ref.binPath).map((f) => ({
    animeId: ref.malId,
    episode: ref.episode,
    ptsMs: f.ptsMs,
    phash: f.phash,
    dhash: f.dhash,
    source: ref.source,
    cl: f.cl,
    segment: segmentOf(ref.tags, f.ptsMs),
  }))
