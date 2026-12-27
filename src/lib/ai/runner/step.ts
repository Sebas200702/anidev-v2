/**
 * One ranked model: reserve within the deadline, then attempt.
 *
 * @module lib/ai/runner/step
 */
import type { AiExecutor } from '@lib/ai/executors'
import type { ActiveModel } from '@lib/ai/providers'
import { release, reserve } from '@lib/ai/quota'
import { attempt, type AttemptOutcome } from './attempt'
import type { AiJob } from './types'

export interface Budget {
  timeoutMs: number
  minimumMs: number
  timeLeft: () => number
}

export type StepOutcome<T> =
  | AttemptOutcome<T>
  /** Nothing was called. */
  | { ok: false; status: 'skipped' }
  /** The run is over. */
  | { ok: false; status: 'halt'; code: 'aborted' | 'no-time' }

/** @throws When the quota store cannot reserve: then nothing is called */
export const step = async <I, T>(
  model: ActiveModel,
  job: AiJob<I>,
  executor: AiExecutor<I, T>,
  { timeoutMs, minimumMs, timeLeft }: Budget
): Promise<StepOutcome<T>> => {
  if (job.signal?.aborted) {
    return { ok: false, status: 'halt', code: 'aborted' }
  }
  if (timeLeft() < minimumMs) {
    return { ok: false, status: 'halt', code: 'no-time' }
  }
  // The budget left by earlier attempts may be too short for this one.
  if ((model.minTimeMs ?? 0) > Math.min(timeoutMs, timeLeft())) {
    return { ok: false, status: 'skipped' }
  }
  const estimate = executor.estimate(job.input, model)
  const reservation = await reserve(model, estimate, job.maxQuotaShare)
  if (!reservation) return { ok: false, status: 'skipped' }
  const remaining = timeLeft()
  const code = job.signal?.aborted
    ? 'aborted'
    : remaining < minimumMs && 'no-time'
  if (code) {
    // A lost release only leaves the estimate charged.
    await release(reservation).catch(() => {})
    return { ok: false, status: 'halt', code }
  }
  return attempt(model, job, executor, {
    reservation,
    estimate,
    timeoutMs: Math.max(0, Math.min(timeoutMs, remaining)),
    isClipped: remaining < timeoutMs,
  })
}
