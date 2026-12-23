/**
 * The last messages of a room, kept in Dragonfly while the room lives.
 *
 * @module domains/party/cache/chat-log/store
 * @remarks
 * Never written to PostgreSQL: what people say goes away with the room. An
 * unreadable log reads as empty.
 */
import { redis } from '@lib/cache/client'
import { CHAT_HISTORY_LENGTH, ROOM_STATE_TTL_SECONDS } from '@party/constants'
import { partyLiveStateError } from '@party/errors'
import { type PartyChatMessage, partyChatHistorySchema } from '@party/schemas'

const keyFor = (code: string) => `party:room:${code}:chat`

/** One round trip, so the log never grows past its cap or loses its expiry. */
const APPEND_SCRIPT = `
redis.call('RPUSH', KEYS[1], ARGV[1])
redis.call('LTRIM', KEYS[1], -tonumber(ARGV[2]), -1)
redis.call('EXPIRE', KEYS[1], ARGV[3])
return 1
`

export const chatLogStore = {
  async append(code: string, message: PartyChatMessage): Promise<void> {
    try {
      await redis.eval(
        APPEND_SCRIPT,
        1,
        keyFor(code),
        JSON.stringify(message),
        CHAT_HISTORY_LENGTH,
        ROOM_STATE_TTL_SECONDS
      )
    } catch (error) {
      throw partyLiveStateError('[APPEND_CHAT]', { code }, error)
    }
  },

  /** Oldest first. */
  async list(code: string): Promise<PartyChatMessage[]> {
    let raw: string[]
    try {
      raw = await redis.lrange(keyFor(code), 0, -1)
    } catch (error) {
      throw partyLiveStateError('[LIST_CHAT]', { code }, error)
    }
    try {
      const parsed = partyChatHistorySchema.safeParse(
        raw.map((entry) => JSON.parse(entry))
      )
      return parsed.success ? parsed.data : []
    } catch {
      return []
    }
  },

  /** Pushes the expiry forward (heartbeat). */
  async touch(code: string): Promise<void> {
    try {
      await redis.expire(keyFor(code), ROOM_STATE_TTL_SECONDS)
    } catch (error) {
      throw partyLiveStateError('[TOUCH_CHAT]', { code }, error)
    }
  },

  async clear(code: string): Promise<void> {
    try {
      await redis.del(keyFor(code))
    } catch (error) {
      throw partyLiveStateError('[CLEAR_CHAT]', { code }, error)
    }
  },
}
