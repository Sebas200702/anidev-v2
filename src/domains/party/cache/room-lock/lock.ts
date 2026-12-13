/**
 * Per-room mutual exclusion for command processing.
 *
 * @module domains/party/cache/room-lock/lock
 * @remarks
 * A command reads the room's live state, advances the revision and writes the
 * new state. Without a lock, a client that learns the new revision before the
 * state is written (e.g. from `GET /api/party-rooms/:code`) could read the old
 * state and overwrite the previous command's write. The lock covers the whole
 * read → advance → write sequence across app instances.
 *
 * It is `SET NX PX` with a random owner token and a compare-and-delete release,
 * so a holder whose lock expired can never free someone else's. The TTL bounds
 * the damage of a crashed holder.
 */
import { randomUUID } from 'node:crypto'
import { redis } from '@lib/cache'
import { logger } from '@utils/logger-util'
import {
  ROOM_LOCK_RETRIES,
  ROOM_LOCK_RETRY_DELAY_MS,
  ROOM_LOCK_TTL_MS,
} from '@party/constants'
import { partyLiveStateError, partyRoomBusy } from '@party/errors'

const RELEASE_SCRIPT =
  "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) end return 0"

const keyFor = (code: string) => `party:room:${code}:lock`
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Tries once; on contention waits and tries again, up to the retry budget. */
const acquire = async (
  code: string,
  token: string,
  attempt = 0
): Promise<boolean> => {
  let result: string | null
  try {
    result = await redis.set(keyFor(code), token, 'PX', ROOM_LOCK_TTL_MS, 'NX')
  } catch (error) {
    throw partyLiveStateError('[LOCK_PARTY_ROOM]', { code }, error)
  }
  if (result === 'OK') return true
  if (attempt >= ROOM_LOCK_RETRIES - 1) return false
  await sleep(ROOM_LOCK_RETRY_DELAY_MS)
  return acquire(code, token, attempt + 1)
}

/**
 * Runs `work` while holding the room lock.
 *
 * @throws DomainError `PARTY_COMMAND_IN_PROGRESS` (409, retryable) when the lock
 * stays taken for about a second.
 */
export const withRoomLock = async <T>(
  code: string,
  work: () => Promise<T>
): Promise<T> => {
  const token = randomUUID()
  if (!(await acquire(code, token))) throw partyRoomBusy(code)
  try {
    return await work()
  } finally {
    try {
      await redis.eval(RELEASE_SCRIPT, 1, keyFor(code), token)
    } catch (error) {
      logger.warn({ err: error, code }, 'Party room lock release failed')
    }
  }
}
