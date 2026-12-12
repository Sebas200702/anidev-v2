/**
 * Live playback state of a room, kept in Dragonfly.
 *
 * @module domains/party/cache/playback-state/store
 * @remarks
 * Deliberately uses `redis` directly instead of the generic cache primitives:
 * those degrade silently (a failed write is only logged), which would let a
 * room drift out of sync with nobody noticing. Here a Redis failure is raised
 * as a 503 `CACHE_ERROR` so the caller can retry. No PostgreSQL write ever
 * happens per playback tick.
 *
 * The key expires after {@link ROOM_STATE_TTL_SECONDS} without a write or a
 * heartbeat touch, so a room that is alive but quiet keeps its state.
 */
import { redis } from '@lib/cache'
import { ROOM_STATE_TTL_SECONDS } from '@party/constants'
import { partyLiveStateError } from '@party/errors'
import {
  type PartyPlaybackState,
  partyPlaybackStateSchema,
} from '@party/schemas'

const keyFor = (code: string) => `party:room:${code}:playback`

export const playbackStateStore = {
  /** Stores the state and refreshes the expiry. */
  async set(code: string, state: PartyPlaybackState): Promise<void> {
    try {
      await redis.set(
        keyFor(code),
        JSON.stringify(state),
        'EX',
        ROOM_STATE_TTL_SECONDS
      )
    } catch (error) {
      throw partyLiveStateError('[SET_PLAYBACK_STATE]', { code }, error)
    }
  },

  /** The stored state, or `undefined` when absent or not a valid state. */
  async get(code: string): Promise<PartyPlaybackState | undefined> {
    let raw: string | null
    try {
      raw = await redis.get(keyFor(code))
    } catch (error) {
      throw partyLiveStateError('[GET_PLAYBACK_STATE]', { code }, error)
    }
    if (!raw) return undefined

    try {
      const parsed = partyPlaybackStateSchema.safeParse(JSON.parse(raw))
      return parsed.success ? parsed.data : undefined
    } catch {
      return undefined
    }
  },

  /** Pushes the expiry forward without rewriting the state (heartbeat). */
  async touch(code: string): Promise<void> {
    try {
      await redis.expire(keyFor(code), ROOM_STATE_TTL_SECONDS)
    } catch (error) {
      throw partyLiveStateError('[TOUCH_PLAYBACK_STATE]', { code }, error)
    }
  },

  /** Drops the state, e.g. when the room closes. */
  async clear(code: string): Promise<void> {
    try {
      await redis.del(keyFor(code))
    } catch (error) {
      throw partyLiveStateError('[CLEAR_PLAYBACK_STATE]', { code }, error)
    }
  },
}
