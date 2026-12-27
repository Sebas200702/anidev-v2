/**
 * Wires the usage history to the recorder hook of the engine.
 *
 * @module domains/ai/repositories/ai-usage/connect
 */
import { env } from '@config/env'
import { logAiCall, setAiRecorder } from '@lib/ai/recorder'
import type { AiAttemptRecord } from '@lib/ai/types'
import { logger } from '@utils/logger-util'
import { aiUsageRepository } from './repository'

const store = async (record: AiAttemptRecord): Promise<void> => {
  logAiCall(record)
  // Specs that mock the env without a database must not try to reach one.
  if (!env.DATABASE_URL) return
  try {
    await aiUsageRepository.record(record)
  } catch (error) {
    // Only the name: a driver error carries the query and its values.
    const { agent, provider } = record
    const name = error instanceof Error ? error.name : 'unknown'
    logger.warn({ agent, provider, error: name }, 'AI call not stored')
  }
}

let isConnected = false

/** Safe to call many times; only the first call replaces the recorder. */
export const connectAiUsage = (): void => {
  if (isConnected) return
  isConnected = true
  setAiRecorder(store)
}
