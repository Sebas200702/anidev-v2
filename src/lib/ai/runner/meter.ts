/**
 * The requests of one attempt: each with its own reservation and usage.
 *
 * @module lib/ai/runner/meter
 */
import type { StepMeter } from '@lib/ai/executors'
import type { ActiveModel } from '@lib/ai/providers'
import { type Reservation, reserve } from '@lib/ai/quota'
import type { AiUsage } from '@lib/ai/types'

export interface MeterStep {
  reservation: Reservation
  estimate: AiUsage
  usage?: Partial<AiUsage>
  startedAt: number
  latencyMs?: number
}

export interface AttemptMeter extends StepMeter {
  steps: MeterStep[]
  /** Why a later request could not be reserved. */
  refusal?: { error: unknown }
  isSpent: boolean
  /** Whether this is a tool conversation: only that one asks to begin. */
  hasTools: () => boolean
  /**
   * The provider answered its last request: what fails now, a slow tool
   * included, is not its fault.
   */
  isBetweenRequests: () => boolean
}

/** @param reservation - Already made for the first request */
export const createMeter = (
  model: ActiveModel,
  share: number | undefined,
  reservation: Reservation,
  estimate: AiUsage
): AttemptMeter => {
  let requests = 0
  let isPending = false
  const meter: AttemptMeter = {
    steps: [{ reservation, estimate, startedAt: Date.now() }],
    isSpent: false,
    begin: async (next) => {
      if (requests > 0) {
        const made = await reserve(model, next, share).catch((error) => {
          meter.refusal = { error }
          throw error
        })
        if (!made) {
          meter.isSpent = true
          throw new Error('AI step quota spent')
        }
        meter.steps.push({
          reservation: made,
          estimate: next,
          startedAt: Date.now(),
        })
      }
      requests += 1
      isPending = true
    },
    end: (usage) => {
      const step = meter.steps[meter.steps.length - 1]
      step.usage = usage
      step.latencyMs = Date.now() - step.startedAt
      isPending = false
    },
    hasTools: () => requests > 0,
    isBetweenRequests: () => requests > 0 && !isPending,
  }
  return meter
}
