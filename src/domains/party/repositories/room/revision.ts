/**
 * Room revision: the sequence number of the commands applied to a room.
 *
 * @module domains/party/repositories/room/revision
 * @remarks
 * `advance` is a compare-and-set in one `UPDATE`: Postgres row locking
 * serializes concurrent commands, so of N commands built on the same revision
 * exactly one wins and the others are told they are stale. No application-side
 * lock is needed.
 */
import { db } from '@db/client'
import { partyRoom } from '@db/schemas/party-room'
import { and, eq, sql } from 'drizzle-orm'
import { wrapDb } from '@shared/errors/db-errors'

export const roomRevisionRepository = {
  /**
   * Moves the room from `expected` to `expected + 1` and refreshes its activity.
   *
   * @returns The new revision, or `undefined` when the room is closed, unknown
   * or already past `expected` (a stale command).
   */
  async advance(roomId: number, expected: number): Promise<number | undefined> {
    return wrapDb(
      '[ADVANCE_PARTY_REVISION]',
      { roomId, expected },
      async () => {
        const [updated] = await db
          .update(partyRoom)
          .set({
            revision: sql`${partyRoom.revision} + 1`,
            lastActivityAt: sql`now()`,
          })
          .where(
            and(
              eq(partyRoom.id, roomId),
              eq(partyRoom.revision, expected),
              eq(partyRoom.isActive, true)
            )
          )
          .returning({ revision: partyRoom.revision })
        return updated?.revision
      }
    )
  },

  /** The room's current revision, or `undefined` when it does not exist. */
  async current(roomId: number): Promise<number | undefined> {
    return wrapDb('[READ_PARTY_REVISION]', { roomId }, async () => {
      const [row] = await db
        .select({ revision: partyRoom.revision })
        .from(partyRoom)
        .where(eq(partyRoom.id, roomId))
        .limit(1)
      return row?.revision
    })
  },
}
