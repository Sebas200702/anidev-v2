/**
 * What a thrown attempt leaves behind: quota, cooldown and records.
 *
 * @module lib/ai/runner/fail-attempt
 * @remarks
 * A failure that reached the provider (timeout and 429 included) keeps the
 * whole reservation: over-counting is safe, under-counting could pass a free
 * limit.
 */
import { coolDown } from '@lib/ai/cooldown'
import type { ActiveModel } from '@lib/ai/providers'
import { release, type Reservation } from '@lib/ai/quota'
import { logger } from '@utils/logger-util'
import type { AttemptOutcome } from './attempt'
import { ABORTED, classify, type Failure } from './classify'
import type { AttemptMeter } from './meter'
import { quietly, recorderFor, settleSteps } from './settle-step'
import type { AiJob } from './types'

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

interface Thrown {
  error: unknown
  timeoutMs: number
  isClipped: boolean
}

/** @throws When the quota store could not reserve a later request */
export const failAttempt = async <I>(
  model: ActiveModel,
  job: AiJob<I>,
  meter: AttemptMeter,
  { error, timeoutMs, isClipped }: Thrown
): Promise<AttemptOutcome<never>> => {
  const { steps } = meter
  // Nothing was sent for the request that found no quota.
  if (meter.refusal || meter.isSpent) {
    await settleSteps(model, job.agent, steps)
    if (meter.refusal) throw meter.refusal.error
    return { ok: false, status: 'no-quota', isProviderWide: false }
  }
  // The error is never logged: it holds the prompt and the response.
  const failure = job.signal?.aborted
    ? { ...ABORTED }
    : classify(
        error,
        model.invalidOutputCodes,
        meter.hasTools() && model.toolCall400IsInvalidOutput
      )
  const { status, isProviderWide, wasReached } = failure
  if (meter.isBetweenRequests()) {
    await settleSteps(model, job.agent, steps, status)
    return { ok: false, status, isProviderWide: false }
  }
  // Running out of the caller's budget is not the provider being slow.
  const isShort = isClipped || timeoutMs < MIN_TIMEOUT_TO_COOL_MS
  if (isShort && status === 'timeout') failure.cooldownMs = 0
  const last = steps[steps.length - 1]
  await settleSteps(model, job.agent, steps.slice(0, -1))
  await penalize(model, failure, last.reservation, job.agent)
  const record = recorderFor(model, job.agent)
  record(last, status, wasReached ? last.estimate : {})
  return { ok: false, status, isProviderWide }
}
