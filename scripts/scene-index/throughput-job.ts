/**
 * Job type, sidecar reader and hardware-decode fallback of the indexer.
 *
 * @module scripts/scene-index/throughput-job
 */
import { existsSync, readFileSync } from 'node:fs'
import { HWACCEL, paths } from './config'
import { BudgetError } from './hls'
import type { EpisodeSidecar, PlayableSource, PositiveSlot } from './types'

export const readSidecar = (
  malId: number,
  ep: number
): EpisodeSidecar | null =>
  existsSync(paths.episodeJson(malId, ep))
    ? (JSON.parse(
        readFileSync(paths.episodeJson(malId, ep), 'utf8')
      ) as EpisodeSidecar)
    : null

export interface Job {
  malId: number
  ep: number
  kind: 'full' | 'distractor'
  primary: PlayableSource
  secondary: PlayableSource | null
  slots: { slot: PositiveSlot; n: number }[]
  windowSec: number
}

/**
 * Runs `once(job, hw)`; when hardware decode fails the window is indexed
 * again in software (and the failure is logged).
 */
export const withHwFallback = async (
  job: Job,
  once: (job: Job, hw: boolean) => Promise<EpisodeSidecar>
): Promise<EpisodeSidecar> => {
  if (HWACCEL === 'none') return once(job, false)
  try {
    return await once(job, true)
  } catch (e) {
    if (e instanceof BudgetError) throw e
    console.error(
      `[hw-fallback] ${job.malId} ep${job.ep}: ${(e as Error).message}`
    )
    return once(job, false)
  }
}
