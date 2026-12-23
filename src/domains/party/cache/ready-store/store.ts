/**
 * Whose device has loaded what the room is about to play.
 *
 * @module domains/party/cache/ready-store/store
 * @remarks
 * One key per start (`startId`), so answers about the previous item never count
 * for the next one. It expires by itself.
 */
import { redis } from '@lib/cache'
import { READY_TTL_SECONDS } from '@party/constants'
import { partyLiveStateError } from '@party/errors'

export interface ReadyPeople {
  userIds: string[]
  /** Epoch milliseconds when the first one was. */
  firstAt: number
}

export const readyStore = {
  /** Adds someone; who was already in keeps their moment. */
  async add(
    code: string,
    startId: string,
    userId: string,
    nowMs: number
  ): Promise<ReadyPeople> {
    const key = `party:room:${code}:ready:${startId}`
    try {
      await redis.zadd(key, 'NX', nowMs, userId)
      await redis.expire(key, READY_TTL_SECONDS)
      const [userIds, first] = await Promise.all([
        redis.zrange(key, 0, -1),
        redis.zrange(key, 0, 0, 'WITHSCORES'),
      ])
      return { userIds, firstAt: Number(first[1] ?? nowMs) }
    } catch (error) {
      throw partyLiveStateError('[ADD_PARTY_READY]', { code }, error)
    }
  },
}
