/**
 * Data access for the AI usage history.
 *
 * @module domains/ai/repositories/ai-usage/repository
 * @remarks
 * Growth is bounded like the search history: a cap pruned on insert.
 */
import { db } from '@db/client'
import { aiCall } from '@db/schemas/ai-call'
import type { AiAttemptRecord } from '@lib/ai/types'
import { wrapDb } from '@shared/errors/db-errors'
import { lte } from 'drizzle-orm'
import { toAiCallRow } from './row'

/** Newest rows kept; free quotas allow a few hundred calls a day. */
export const AI_CALL_CAP = 100_000

export const aiUsageRepository = {
  /**
   * Inserts one attempt and drops the rows older than the newest
   * {@link AI_CALL_CAP}.
   *
   * @throws {InfraError} On database failure (`[RECORD_AI_CALL]`)
   */
  async record(record: AiAttemptRecord): Promise<void> {
    const { agent, provider } = record
    return wrapDb('[RECORD_AI_CALL]', { agent, provider }, async () => {
      const [inserted] = await db
        .insert(aiCall)
        .values(toAiCallRow(record))
        .returning({ id: aiCall.id })
      if (!inserted) return
      await db.delete(aiCall).where(lte(aiCall.id, inserted.id - AI_CALL_CAP))
    })
  },
}
