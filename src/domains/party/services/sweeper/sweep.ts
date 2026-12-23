/**
 * One idle-room sweep.
 *
 * @module domains/party/services/sweeper/sweep
 * @remarks
 * Takes a short Dragonfly lock first so several app instances do not sweep at
 * once. Closing is a single database `UPDATE`, so it is safe even if the lock is
 * lost; the lock only avoids redundant work. Never throws: a failed sweep is
 * logged and retried on the next tick.
 */
import { redis } from '@lib/cache'
import {
  ROOM_IDLE_CLOSE_SECONDS,
  SWEEP_LOCK_TTL_SECONDS,
} from '@party/constants'
import { roomIdleRepository } from '@party/repositories/room'
import { logger } from '@utils/logger-util'
import { broadcast } from '@party/services/room-broadcast'
import { clearLiveState } from '@party/services/departure'
import { evictStaleMembers } from './evict'

const LOCK_KEY = 'party:sweeper:lock'

const closeRoomState = async (code: string) => {
  try {
    await clearLiveState(code)
  } catch (error) {
    // The key expires with the idle window anyway; announcing matters more.
    logger.warn({ err: error, code }, 'Party idle room state not cleared')
  }
  await broadcast(code, { type: 'closed', data: { reason: 'idle' } })
}

/** Takes out who is gone, closes idle rooms and announces it. @returns The codes closed by this call. */
export const sweepIdleRooms = async (): Promise<string[]> => {
  try {
    const lock = await redis.set(
      LOCK_KEY,
      '1',
      'EX',
      SWEEP_LOCK_TTL_SECONDS,
      'NX'
    )
    if (lock !== 'OK') return []

    await evictStaleMembers()
    const closed = await roomIdleRepository.closeIdle(ROOM_IDLE_CLOSE_SECONDS)
    await Promise.all(closed.map(closeRoomState))
    return closed
  } catch (error) {
    logger.warn({ err: error }, 'Party idle sweep failed')
    return []
  }
}
