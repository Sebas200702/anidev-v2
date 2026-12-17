/**
 * Query stills of an episode window saved before its pass.
 *
 * @module scripts/scene-index/index-stills
 */
import type { PlannedPositive } from './window'
import { saveSecondary } from './queries'
import type { Job } from './throughput-job'
import type { PlayableSource } from './types'

/**
 * Cheap and idempotent: done first so a budget stop never wastes a window.
 * Alt decode modes cut no frames in the pass, so every positive is a still.
 */
export const saveStills = async (
  plan: PlannedPositive[],
  alt: boolean,
  job: Job
): Promise<void> => {
  const { malId, ep, primary: src } = job
  for (const p of plan.filter((x) => alt || (x.secondary && job.secondary))) {
    const second = p.secondary && job.secondary
    await saveSecondary(
      p.id,
      malId,
      ep,
      p.t,
      second ? (job.secondary as PlayableSource) : src,
      second ? 'secondary' : 'primary'
    )
  }
}
