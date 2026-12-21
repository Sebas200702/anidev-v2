/**
 * Verifies one queued batch (S29): spot-check k random frames against the
 * same source, then store the batch or flag the IP.
 *
 * @module scripts/scene-index/crowd-process
 */
import { SCENE_MAX_DISTANCE } from '@search/services/image-search/scene-config'
import { sceneCoverageRepository } from '@search/repositories/scene-coverage'
import { flagIpHash } from '@search/services/scene-crowd'
import { filterCrowdFrames } from './crowd-filter'
import { decodeFramesAt } from './crowd-decode'
import {
  crowdSource,
  decide,
  distances,
  pickFrameTimes,
  toClaimed,
} from './crowd-logic'
import { insertCrowdFrames } from './crowd-sql'
import type {
  CrowdEntry,
  Queryable,
  Verdict,
  VerifyOptions,
} from './crowd-types'

export interface BatchResult extends Verdict {
  bytes: number
  inserted: number
  flat: number
  shared: number
}

/**
 * @throws {Error} On any failure of ours (source, network, decode, database):
 * the caller retries or drops, and never flags the IP for it
 */
export const processEntry = async (
  entry: CrowdEntry,
  opts: VerifyOptions,
  db: Queryable,
  next: () => number = Math.random
): Promise<BatchResult> => {
  const source = crowdSource(entry.sourceId)
  if (!source) throw new Error(`malformed source id ${entry.sourceId}`)
  const counter = { bytes: 0 }
  const times = pickFrameTimes(entry.frames, opts.k, next)
  const decoded = await decodeFramesAt(
    entry.animeId,
    entry.episode,
    entry.sourceId,
    times,
    counter
  )
  const claimed = toClaimed(entry.frames)
  const verdict = decide(distances(decoded, claimed), opts, SCENE_MAX_DISTANCE)
  const result: BatchResult = {
    ...verdict,
    bytes: counter.bytes,
    inserted: 0,
    flat: 0,
    shared: 0,
  }
  if (verdict.outcome === 'reject') {
    await flagIpHash(entry.ipHash)
    return result
  }
  const { keep, flat, shared } = await filterCrowdFrames(
    db,
    entry.animeId,
    claimed
  )
  result.flat = flat
  result.shared = shared
  result.inserted = await insertCrowdFrames(
    db,
    keep.map((f) => ({
      animeId: entry.animeId,
      episode: entry.episode,
      ptsMs: f.ptsMs,
      phash: f.phash,
      dhash: f.dhash,
      source,
    }))
  )
  await sceneCoverageRepository.unionRange(
    entry.animeId,
    entry.episode,
    entry.startMs,
    entry.endMs
  )
  return result
}
