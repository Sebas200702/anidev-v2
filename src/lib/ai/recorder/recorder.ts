/**
 * Hook that receives every provider call. Logs by default.
 *
 * @module lib/ai/recorder/recorder
 */
import type { AiAttemptRecord } from '@lib/ai/types'
import { logger } from '@utils/logger-util'

export type AiRecorder = (record: AiAttemptRecord) => void | Promise<void>

const logRecorder: AiRecorder = (record) => {
  logger.info(record, 'AI call')
}

let current = logRecorder

/** Replaces the recorder; without an argument restores the log one. */
export const setAiRecorder = (recorder: AiRecorder = logRecorder): void => {
  current = recorder
}

/** Never waits and never fails the call. */
export const recordAttempt = (record: AiAttemptRecord): void => {
  void (async () => {
    try {
      await current(record)
    } catch {
      logger.warn(
        { agent: record.agent, provider: record.provider },
        'AI call record failed'
      )
    }
  })()
}
