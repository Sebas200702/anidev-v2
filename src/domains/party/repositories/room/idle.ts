/**
 * Closing rooms nobody has touched for a while.
 *
 * @module domains/party/repositories/room/idle
 */
import { db } from '@db/client'
import { partyRoom } from '@db/schemas/party-room'
import { and, eq, sql } from 'drizzle-orm'
import { dbError } from '@shared/errors/db-errors'

export const roomIdleRepository = {
  /**
   * Closes every active room whose last activity is older than `idleSeconds`.
   *
   * @remarks
   * One `UPDATE … RETURNING`, so each room is reported by exactly one caller
   * even if two instances sweep at once.
   * @returns The codes of the rooms that were closed by this call.
   */
  async closeIdle(idleSeconds: number): Promise<string[]> {
    try {
      const closed = await db
        .update(partyRoom)
        .set({ isActive: false })
        .where(
          and(
            eq(partyRoom.isActive, true),
            sql`${partyRoom.lastActivityAt} < now() - make_interval(secs => ${idleSeconds})`
          )
        )
        .returning({ code: partyRoom.code })
      return closed.map(({ code }) => code)
    } catch (error) {
      throw dbError('[CLOSE_IDLE_PARTY_ROOMS]', { idleSeconds }, error)
    }
  },
}
