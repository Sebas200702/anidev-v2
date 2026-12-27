/**
 * One ranked model: reserve within the deadline, then attempt.
 *
 * @module lib/ai/runner/step
 */
import type { AiExecutor } from '@lib/ai/executors'
import type { ActiveModel } from '@lib/ai/providers'
import { release, reserve } from '@lib/ai/quota'
import type { AiUsage } from '@lib/ai/types'
import { attempt, type AttemptOutcome } from './attempt'
import type { AiJob } from './types'

export interface Budget {
  estimate: AiUsage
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
  { estimate, timeoutMs, minimumMs, timeLeft }: Budget
): Promise<StepOutcome<T>> => {
  if (job.signal?.aborted) {
    return { ok: false, status: 'halt', code: 'aborted' }
  }
  if (timeLeft() < minimumMs) {
    return { ok: false, status: 'halt', code: 'no-time' }
  }
  const reservation = await reserve(model, estimate)
  if (!reservation) return { ok: false, status: 'skipped' }
  if (job.signal?.aborted) {
    await release(reservation)
    return { ok: false, status: 'halt', code: 'aborted' }
  }
  const remaining = timeLeft()
  return attempt(model, job, executor, {
    reservation,
    estimate,
    timeoutMs: Math.max(0, Math.min(timeoutMs, remaining)),
    isClipped: remaining < timeoutMs,
  })
}
