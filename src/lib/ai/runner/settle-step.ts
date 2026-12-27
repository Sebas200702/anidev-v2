/**
 * Corrects the quota of one request and records it.
 *
 * @module lib/ai/runner/settle-step
 */
import type { ActiveModel } from '@lib/ai/providers'
import { settle } from '@lib/ai/quota'
import { recordAttempt } from '@lib/ai/recorder'
import type { AiAttemptStatus, AiUsage } from '@lib/ai/types'
import { logger } from '@utils/logger-util'
import type { MeterStep } from './meter'

/** A lost correction only leaves the higher estimate charged. */
export const quietly = async (work: Promise<unknown>, provider: string) => {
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

export const recorderFor =
  (model: ActiveModel, agent: string) =>
  (step: MeterStep, status: AiAttemptStatus, usage: AiUsage) =>
    recordAttempt({
      agent,
      provider: model.provider,
      model: model.model,
      modality: model.modality,
      status,
      usage,
      latencyMs: step.latencyMs ?? Date.now() - step.startedAt,
      at: new Date(step.startedAt),
    })

/** Settles requests that reported their usage, or keeps the estimate. */
export const settleSteps = async (
  model: ActiveModel,
  agent: string,
  steps: MeterStep[],
  statusOfLast: AiAttemptStatus = 'success'
): Promise<AiUsage> => {
  const record = recorderFor(model, agent)
  const total: AiUsage = {}
  for (const [index, step] of steps.entries()) {
    const usage = withReported(step.estimate, step.usage ?? {})
    await quietly(settle(step.reservation, usage), model.provider)
    record(step, index < steps.length - 1 ? 'success' : statusOfLast, usage)
    for (const [name, amount] of Object.entries(usage)) {
      total[name] = (total[name] ?? 0) + amount
    }
  }
  return total
}
