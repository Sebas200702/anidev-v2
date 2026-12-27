/**
 * @module lib/ai/runner/failure-code
 */
import { type AiFailureCode, QuotaStoreError } from '@lib/ai/errors'
import { logger } from '@utils/logger-util'

/**
 * @returns The code of an unexpected throw. Only the error name is logged:
 *   messages may hold prompts or outputs.
 */
export const failureCode = (agent: string, error: unknown): AiFailureCode => {
  if (error instanceof QuotaStoreError) return 'quota-store'
  const name = error instanceof Error ? error.name : typeof error
  logger.error({ agent, error: name }, 'AI run failed')
  return 'internal'
}
