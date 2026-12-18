/**
 * The queue of an account, shared by every device of its owner.
 *
 * @module domains/user/services/user-queue/service
 * @remarks
 * Every call takes the user id from the session, never from the request, so a
 * person can only read and write their own queue.
 */
import { userQueueRepository } from '@user/repositories/user-queue'

export const userQueueService = {
  /** The saved queue, or `snapshot: null` when this account never saved one. */
  async get(userId: string) {
    const row = await userQueueRepository.find(userId)
    return {
      snapshot: row?.snapshot ?? null,
      updatedAt: row?.updatedAt.toISOString() ?? null,
    }
  },

  async put(userId: string, snapshot: unknown) {
    const updatedAt = await userQueueRepository.upsert(userId, snapshot)
    return { updatedAt: updatedAt.toISOString() }
  },
}
