/**
 * The room queue, kept in Dragonfly next to the playback state.
 *
 * @module domains/party/cache/queue-state/store
 * @remarks
 * Uses `redis` directly so a failure surfaces as a 503 instead of silently
 * degrading. A missing, corrupt or inconsistent value reads as an empty queue.
 */
import { redis } from '@lib/cache'
import { ROOM_STATE_TTL_SECONDS } from '@party/constants'
import { partyLiveStateError } from '@party/errors'
import { queueStateSchema } from '@party/schemas'
import { type QueueState, emptyQueue } from '@party/utils/apply-queue'

const keyFor = (code: string) => `party:room:${code}:queue`

export const queueStateStore = {
  async set(code: string, queue: QueueState): Promise<void> {
    try {
      await redis.set(
        keyFor(code),
        JSON.stringify(queue),
        'EX',
        ROOM_STATE_TTL_SECONDS
      )
    } catch (error) {
      throw partyLiveStateError('[SET_QUEUE_STATE]', { code }, error)
    }
  },

  async get(code: string): Promise<QueueState> {
    let raw: string | null
    try {
      raw = await redis.get(keyFor(code))
    } catch (error) {
      throw partyLiveStateError('[GET_QUEUE_STATE]', { code }, error)
    }
    if (!raw) return emptyQueue()
    try {
      const parsed = queueStateSchema.safeParse(JSON.parse(raw))
      return parsed.success ? parsed.data : emptyQueue()
    } catch {
      return emptyQueue()
    }
  },

  /** Pushes the expiry forward without rewriting the queue (heartbeat). */
  async touch(code: string): Promise<void> {
    try {
      await redis.expire(keyFor(code), ROOM_STATE_TTL_SECONDS)
    } catch (error) {
      throw partyLiveStateError('[TOUCH_QUEUE_STATE]', { code }, error)
    }
  },

  async clear(code: string): Promise<void> {
    try {
      await redis.del(keyFor(code))
    } catch (error) {
      throw partyLiveStateError('[CLEAR_QUEUE_STATE]', { code }, error)
    }
  },
}
