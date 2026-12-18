/**
 * Data access for the queue of an account.
 *
 * @module domains/user/repositories/user-queue/repository
 */
import { db } from '@db/client'
import { userQueue } from '@db/schemas/user-queue'
import { eq } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'

export interface UserQueueRow {
  snapshot: unknown
  updatedAt: Date
}

export const userQueueRepository = {
  async find(userId: string): Promise<UserQueueRow | undefined> {
    try {
      const [row] = await db
        .select({
          snapshot: userQueue.snapshot,
          updatedAt: userQueue.updatedAt,
        })
        .from(userQueue)
        .where(eq(userQueue.userId, userId))
        .limit(1)
      return row
    } catch (error) {
      throw dbError('[GET_USER_QUEUE]', { userId }, error)
    }
  },

  /** Replaces the whole queue of the user: the last device to save wins. */
  async upsert(userId: string, snapshot: unknown): Promise<Date> {
    try {
      const updatedAt = new Date()
      await db
        .insert(userQueue)
        .values({ userId, snapshot, updatedAt })
        .onConflictDoUpdate({
          target: userQueue.userId,
          set: { snapshot, updatedAt },
        })
      return updatedAt
    } catch (error) {
      throw dbError('[PUT_USER_QUEUE]', { userId }, error)
    }
  },
}
