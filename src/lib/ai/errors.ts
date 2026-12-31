/**
 * Typed failure of an AI run.
 *
 * @module lib/ai/errors
 * @remarks
 * Carries no cause and no provider message: SDK errors hold the prompt and the
 * response body.
 */
import type { AiUsage } from './types'

/**
 * `unavailable`: no provider configured. `exhausted`: all over quota, cooling
 * down or rate limiting. `failed`: anything else.
 */
export type AiFailureReason = 'unavailable' | 'exhausted' | 'failed'

export type AiFailureCode =
  | 'no-provider'
  | 'no-quota'
  | 'quota-store'
  | 'invalid-input'
  | 'bad-request'
  | 'all-failed'
  | 'aborted'
  | 'no-time'
  | 'internal'

const REASONS: Record<AiFailureCode, AiFailureReason> = {
  'no-provider': 'unavailable',
  'no-quota': 'exhausted',
  'quota-store': 'failed',
  'invalid-input': 'failed',
  'bad-request': 'failed',
  'all-failed': 'failed',
  aborted: 'failed',
  'no-time': 'failed',
  internal: 'failed',
}

export class AiError extends Error {
  readonly reason: AiFailureReason

  constructor(
    readonly code: AiFailureCode,
    readonly attempts = 0,
    readonly requests = attempts,
    /** What the answers thrown away cost, when a provider answered. */
    readonly usage?: AiUsage
  ) {
    super(`AI run ${REASONS[code]}: ${code}`)
    this.name = 'AiError'
    this.reason = REASONS[code]
  }
}

/** Dragonfly refused or did not answer. */
export class QuotaStoreError extends Error {
  override readonly name = 'QuotaStoreError'
}

/** Runs one store command, so its failure is told apart from a bug. */
export const storeCommand = async <T>(command: () => Promise<T>) => {
  try {
    return await command()
  } catch {
    throw new QuotaStoreError('AI quota store unavailable')
  }
}
