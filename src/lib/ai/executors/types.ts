/**
 * What differs between modalities. Quota, cooldown and rotation do not.
 *
 * @module lib/ai/executors/types
 */
import type { ActiveModel } from '@lib/ai/providers/types'
import type { AiUsage } from '@lib/ai/types'

export type CallOutcome<T> = { usage: Partial<AiUsage> } & (
  | { ok: true; output: T }
  | { ok: false }
)

export interface CallContext {
  /** Time this attempt may take. */
  timeoutMs: number
  signal?: AbortSignal
}

export interface AiExecutor<I, T> {
  /** Whether a model can take this input; asked before any quota is spent. */
  accepts?: (input: I, model: ActiveModel) => boolean
  /** Worst-case amounts, reserved before the call. */
  estimate: (input: I, model: ActiveModel) => AiUsage
  /** Returns invalid output as `ok: false`; throws transport errors. */
  call: (
    model: ActiveModel,
    input: I,
    context: CallContext
  ) => Promise<CallOutcome<T>>
}
