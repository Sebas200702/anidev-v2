/**
 * Data access for the queue of an account.
 *
 * @module domains/user/repositories/user-queue/repository
 */
import { db } from '@db/client'
import { userQueue } from '@db/schemas/user-queue'
import { eq } from 'drizzle-orm'
import { wrapDb } from '@shared/errors/db-errors'

export interface UserQueueRow {
  snapshot: unknown
  updatedAt: Date
}

export const userQueueRepository = {
  async find(userId: string): Promise<UserQueueRow | undefined> {
    return wrapDb('[GET_USER_QUEUE]', { userId }, async () => {
      const [row] = await db
        .select({
          snapshot: userQueue.snapshot,
          updatedAt: userQueue.updatedAt,
        })
        .from(userQueue)
        .where(eq(userQueue.userId, userId))
        .limit(1)
      return row
    })
  },

  /** Replaces the whole queue of the user: the last device to save wins. */
  async upsert(userId: string, snapshot: unknown): Promise<Date> {
    return wrapDb('[PUT_USER_QUEUE]', { userId }, async () => {
      const updatedAt = new Date()
      await db
        .insert(userQueue)
        .values({ userId, snapshot, updatedAt })
        .onConflictDoUpdate({
          target: userQueue.userId,
          set: { snapshot, updatedAt },
        })
      return updatedAt
    })
  },
}
