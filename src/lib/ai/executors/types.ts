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
  /** Charges the requests of a tool conversation one by one. */
  meter?: StepMeter
}

export interface StepMeter {
  /**
   * Called before each model request; the first one is already reserved.
   *
   * @throws When there is no quota left for it: nothing may be sent then
   */
  begin: (estimate: AiUsage) => Promise<void>
  /** The usage the request reported. */
  end: (usage: Partial<AiUsage>) => void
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
