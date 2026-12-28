/**
 * One reserved call: charge, cool down and record it.
 *
 * @module lib/ai/runner/attempt
 */
import type { AiExecutor } from '@lib/ai/executors'
import type { ActiveModel } from '@lib/ai/providers'
import type { Reservation } from '@lib/ai/quota'
import type { AiAttemptStatus, AiUsage } from '@lib/ai/types'
import { failAttempt } from './fail-attempt'
import { createMeter } from './meter'
import { settleSteps } from './settle-step'
import type { AiJob } from './types'

export type AttemptOutcome<T> = CallOutcome<T> & {
  /** Sent to the provider: one, or one per step of a conversation. */
  requests: number
}

export type CallOutcome<T> =
  | { ok: true; output: T; usage: AiUsage }
  | {
      ok: false
      /** `no-quota`: a later request of the attempt did not fit. */
      status: AiAttemptStatus | 'no-quota'
      isProviderWide: boolean
      /** Of an answer that was thrown away. */
      usage?: AiUsage
    }

export interface AttemptPlan {
  reservation: Reservation
  estimate: AiUsage
  timeoutMs: number
  /** The caller's budget cut the timeout short. */
  isClipped: boolean
}

export const attempt = async <I, T>(
  model: ActiveModel,
  job: AiJob<I>,
  executor: AiExecutor<I, T>,
  { reservation, estimate, timeoutMs, isClipped }: AttemptPlan
): Promise<AttemptOutcome<T>> => {
  const meter = createMeter(model, job.maxQuotaShare, reservation, estimate)
  const { steps } = meter
  const close = (status?: AiAttemptStatus) =>
    settleSteps(model, job.agent, steps, status)
  const settled = (outcome: CallOutcome<T>): AttemptOutcome<T> => ({
    ...outcome,
    requests: steps.length,
  })
  try {
    const outcome = await executor.call(model, job.input, {
      timeoutMs,
      signal: job.signal,
      meter,
    })
    // A single request reports its usage with the outcome.
    if (!meter.isBetweenRequests()) steps[0].usage = outcome.usage
    const usage = await close(outcome.ok ? 'success' : 'invalid-output')
    return settled(
      outcome.ok
        ? { ok: true, output: outcome.output, usage }
        : { ok: false, status: 'invalid-output', isProviderWide: false, usage }
    )
  } catch (error) {
    return settled(
      await failAttempt(model, job, meter, { error, timeoutMs, isClipped })
    )
  }
}
