/**
 * Sidecar of one indexed episode (written last: it marks the episode done).
 *
 * @module scripts/scene-index/index-sidecar
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { DECODE, paths } from './config'
import { RECORD_BYTES } from './frame-store'
import type { SkipState } from './skip-state'
import type { Job } from './throughput-job'
import type { EpisodeSidecar } from './types'

/** Sidecar `skip` block of an episode that went through the op/ed handling. */
const skipReport = (
  s: SkipState,
  total: number,
  keptBytes: number
): NonNullable<EpisodeSidecar['skip']> => {
  const keptSec = Math.max(1, total - s.plan.skippedSec)
  return {
    intervals: s.intervals,
    decisions: s.decisions.map((d) => ({
      ...d.interval,
      action: d.action,
      ...(d.theme && { theme: d.theme }),
    })),
    segmentsTotal: s.plan.keep.length,
    segmentsSkipped: s.plan.skippedSegments,
    secondsSkipped: Math.round(s.plan.skippedSec * 10) / 10,
    probeBytes: s.probeBytes(),
    bytesSavedEst: Math.round((s.plan.skippedSec * keptBytes) / keptSec),
  }
}

export interface SidecarInput {
  job: Job
  hw: boolean
  alt: boolean
  t0: number
  fps: number
  total: number
  decoded: number
  kept: number
  bytes: number
  firstStart: number
  spanSec: number
  networkBytes: number
  skip: SkipState
  tags: EpisodeSidecar['tags']
}

export const writeSidecar = (i: SidecarInput): EpisodeSidecar => {
  const { job, skip } = i
  const src = job.primary
  const sidecar: EpisodeSidecar = {
    malId: job.malId,
    episode: job.ep,
    kind: job.kind,
    provider: src.provider,
    hardsub: src.hardsub,
    variantHeight: src.height,
    fps: i.fps,
    durationSec: i.total,
    framesDecoded: i.decoded,
    framesKept: i.kept,
    bytes: i.bytes,
    wallMs: Date.now() - i.t0,
    recordBytes: RECORD_BYTES,
    windowStartSec: i.firstStart,
    windowSec: i.spanSec,
    networkBytes: i.networkBytes + skip.probeBytes(),
    ...(i.alt && { decode: DECODE, hwaccel: i.hw ? 'vaapi' : 'none' }),
    ...(i.tags && i.tags.length > 0 && { tags: i.tags }),
    ...(skip.intervals.length > 0 && {
      skip: skipReport(skip, i.total, i.networkBytes),
    }),
  }
  mkdirSync(dirname(paths.episodeJson(job.malId, job.ep)), { recursive: true })
  writeFileSync(paths.episodeJson(job.malId, job.ep), JSON.stringify(sidecar))
  return sidecar
}
