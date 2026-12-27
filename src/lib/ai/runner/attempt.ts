/**
 * One reserved call: charge, cool down and record it.
 *
 * @module lib/ai/runner/attempt
 * @remarks
 * A failure that reached the provider (timeout and 429 included) keeps the
 * whole reservation: over-counting is safe, under-counting could pass a free
 * limit.
 */
import { coolDown } from '@lib/ai/cooldown'
import type { AiExecutor } from '@lib/ai/executors'
import type { ActiveModel } from '@lib/ai/providers'
import { release, type Reservation, settle } from '@lib/ai/quota'
import { recordAttempt } from '@lib/ai/recorder'
import type { AiAttemptStatus, AiUsage } from '@lib/ai/types'
import { logger } from '@utils/logger-util'
import { ABORTED, classify, type Failure } from './classify'
import type { AiJob } from './types'

export type AttemptOutcome<T> =
  | { ok: true; output: T; usage: AiUsage }
  | { ok: false; status: AiAttemptStatus; isProviderWide: boolean }

export interface AttemptPlan {
  reservation: Reservation
  estimate: AiUsage
  timeoutMs: number
  /** The caller's budget cut the timeout short. */
  isClipped: boolean
}

/** A lost correction only leaves the higher estimate charged. */
const quietly = async (work: Promise<unknown>, provider: string) => {
  try {
    await work
  } catch {
    logger.warn({ provider }, 'AI quota store update failed')
  }
}

const withReported = (estimate: AiUsage, reported: Partial<AiUsage>) => {
  const usage: AiUsage = { ...estimate }
  for (const [name, amount] of Object.entries(reported)) {
    if (amount !== undefined) usage[name] = amount
  }
  return usage
}

/** A shorter attempt that times out says nothing about the provider. */
const MIN_TIMEOUT_TO_COOL_MS = 10_000

const penalize = async (
  { provider, model }: ActiveModel,
  { status, cooldownMs, wasReached, isProviderWide, httpStatus }: Failure,
  reservation: Reservation,
  agent: string
) => {
  if (status === 'bad-request' || status === 'rejected') {
    const context = { agent, provider, model, status: httpStatus }
    logger.warn(context, 'AI provider refused the request')
  }
  if (!wasReached) await quietly(release(reservation), provider)
  const scope = isProviderWide ? provider : `${provider}/${model}`
  if (cooldownMs) await quietly(coolDown(scope, cooldownMs), provider)
  if (status === 'auth-error') {
    logger.error({ provider }, 'AI provider rejected its key')
  }
}

export const attempt = async <I, T>(
  model: ActiveModel,
  job: AiJob<I>,
  executor: AiExecutor<I, T>,
  { reservation, estimate, timeoutMs, isClipped }: AttemptPlan
): Promise<AttemptOutcome<T>> => {
  const startedAt = Date.now()
  const record = (status: AiAttemptStatus, usage: AiUsage) =>
    recordAttempt({
      agent: job.agent,
      provider: model.provider,
      model: model.model,
      modality: model.modality,
      status,
      usage,
      latencyMs: Date.now() - startedAt,
      at: new Date(startedAt),
    })
  try {
    const outcome = await executor.call(model, job.input, {
      timeoutMs,
      signal: job.signal,
    })
    const usage = withReported(estimate, outcome.usage)
    await quietly(settle(reservation, usage), model.provider)
    record(outcome.ok ? 'success' : 'invalid-output', usage)
    return outcome.ok
      ? { ok: true, output: outcome.output, usage }
      : { ok: false, status: 'invalid-output', isProviderWide: false }
  } catch (error) {
    // The error is never logged: it holds the prompt and the response.
    const failure = job.signal?.aborted
      ? ABORTED
      : classify(error, model.invalidOutputCodes)
    // Running out of the caller's budget is not the provider being slow.
    const isShort = isClipped || timeoutMs < MIN_TIMEOUT_TO_COOL_MS
    if (isShort && failure.status === 'timeout') failure.cooldownMs = 0
    await penalize(model, failure, reservation, job.agent)
    record(failure.status, failure.wasReached ? estimate : {})
    const { status, isProviderWide } = failure
    return { ok: false, status, isProviderWide }
  }
}
