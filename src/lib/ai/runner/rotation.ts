/**
 * Walks the ranked models until one answers or nothing more may start.
 *
 * @module lib/ai/runner/rotation
 */
import type { AiFailureCode } from '@lib/ai/errors'
import type { AiExecutor } from '@lib/ai/executors'
import type { ActiveModel } from '@lib/ai/providers'
import type { AiUsage } from '@lib/ai/types'
import { failureCode } from './failure-code'
import { type Budget, step, type StepOutcome } from './step'
import type { AiJob } from './types'

export const DEFAULT_TIMEOUT_MS = 30_000
const DEFAULT_MIN_ATTEMPT_MS = 3_000

export type Rotation<T> = { attempts: number; requests: number } & (
  | { model: ActiveModel; output: T; usage: AiUsage }
  | { code: AiFailureCode }
)

const budgetOf = <I>(job: AiJob<I>, startedAt: number): Budget => ({
  timeoutMs: job.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  minimumMs: job.minAttemptMs ?? DEFAULT_MIN_ATTEMPT_MS,
  timeLeft: () =>
    (job.budgetMs ?? Number.POSITIVE_INFINITY) - (Date.now() - startedAt),
})

interface Tally {
  attempts: number
  requests: number
  blocked: Set<string>
  /** Providers that refused the request itself with another 4xx. */
  refused: Set<string>
  hasRealFailure: boolean
}

const spentIn = ({ attempts, requests }: Tally) => ({ attempts, requests })

/** @returns The end of the run, or `undefined` to try the next model */
const judge = <T>(
  model: ActiveModel,
  outcome: StepOutcome<T>,
  tally: Tally
): Rotation<T> | undefined => {
  const stop = (code: AiFailureCode) => ({ ...spentIn(tally), code })
  if (!outcome.ok) {
    if (outcome.status === 'skipped') return
    if (outcome.status === 'halt') return stop(outcome.code)
  }
  tally.attempts += 1
  tally.requests += outcome.requests
  if (outcome.ok) {
    const { output, usage } = outcome
    return { ...spentIn(tally), model, output, usage }
  }
  const { status } = outcome
  if (status === 'aborted') return stop(status)
  // Providers differ in what they accept; two refusing means we are wrong.
  if (status === 'bad-request') {
    tally.refused.add(model.provider)
    if (tally.refused.size > 1) return stop(status)
  }
  if (outcome.isProviderWide) tally.blocked.add(model.provider)
  tally.hasRealFailure ||= status !== 'rate-limited' && status !== 'no-quota'
}

/** Never rejects: an unexpected throw ends the run with its own code. */
export const rotate = async <I, T>(
  job: AiJob<I>,
  executor: AiExecutor<I, T>,
  models: ActiveModel[],
  startedAt: number
): Promise<Rotation<T>> => {
  const budget = budgetOf(job, startedAt)
  const tally: Tally = {
    attempts: 0,
    requests: 0,
    blocked: new Set(),
    refused: new Set(),
    hasRealFailure: false,
  }
  try {
    for (const model of models) {
      if (tally.attempts >= (job.maxAttempts ?? Number.POSITIVE_INFINITY)) break
      if (tally.blocked.has(model.provider)) continue
      const outcome = await step(model, job, executor, budget)
      const end = judge(model, outcome, tally)
      if (end) return end
    }
  } catch (error) {
    return { ...spentIn(tally), code: failureCode(job.agent, error) }
  }
  if (budget.timeLeft() < budget.minimumMs) {
    return { ...spentIn(tally), code: 'no-time' }
  }
  const code = tally.hasRealFailure ? 'all-failed' : 'no-quota'
  return { ...spentIn(tally), code }
}
