/**
 * Runs a job: every eligible model once, until one answers.
 *
 * @module lib/ai/runner/run
 */
import { AiError, type AiFailureCode } from '@lib/ai/errors'
import type { AiExecutor } from '@lib/ai/executors'
import { eligibleModels } from '@lib/ai/providers'
import type { AiResult, AiUsage } from '@lib/ai/types'
import { failureCode } from './failure-code'
import { rankModels } from './rank'
import { DEFAULT_TIMEOUT_MS, rotate } from './rotation'
import type { AiJob } from './types'

const fail = <T>(
  code: AiFailureCode,
  attempts = 0,
  requests = 0,
  usage?: AiUsage
): AiResult<T> => ({
  ok: false,
  error: new AiError(code, attempts, requests, usage),
})

/** @param executor - `undefined` when the modality cannot run yet */
export const runJob = async <I, T>(
  job: AiJob<I>,
  executor: AiExecutor<I, T> | undefined
): Promise<AiResult<T>> => {
  const startedAt = Date.now()
  // Before ranking and reserving: a model that cannot take the input is out.
  const time = Math.min(
    job.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    job.budgetMs ?? Number.POSITIVE_INFINITY
  )
  const models = eligibleModels(job.modality, job.preference).filter(
    (model) =>
      (model.minTimeMs ?? 0) <= time &&
      (executor?.accepts?.(job.input, model) ?? true)
  )
  if (!executor || models.length === 0) return fail('no-provider')
  try {
    const { preference, maxQuotaShare } = job
    const ranked = await rankModels(models, preference, maxQuotaShare)
    const end = await rotate(job, executor, ranked, startedAt)
    if ('code' in end) {
      return fail(end.code, end.attempts, end.requests, end.usage)
    }
    return {
      ok: true,
      output: end.output,
      provider: end.model.provider,
      model: end.model.model,
      attempts: end.attempts,
      requests: end.requests,
      usage: end.usage,
      latencyMs: Date.now() - startedAt,
    }
  } catch (error) {
    // Ranking failed: nothing was called.
    return fail(failureCode(job.agent, error))
  }
}
