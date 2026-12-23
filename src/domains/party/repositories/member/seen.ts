/**
 * Refreshing many members at once.
 *
 * @module domains/party/repositories/member/seen
 */
import { db } from '@db/client'
import { partyMember } from '@db/schemas/party-member'
import { partyRoom } from '@db/schemas/party-room'
import { wrapDb } from '@shared/errors/db-errors'
import { and, eq, inArray, sql } from 'drizzle-orm'

export interface SeenMember {
  roomId: number
  userId: string
}

export const memberSeenRepository = {
  /**
   * Refreshes the members and the activity of their rooms.
   *
   * @remarks
   * Two statements on purpose: leaving locks the room before the member, so
   * holding members while taking rooms could deadlock with it.
   * @returns Those who really are in an open room
   */
  async touchAll(members: readonly SeenMember[]): Promise<SeenMember[]> {
    if (members.length === 0) return []
    return wrapDb('[TOUCH_PARTY_MEMBERS]', {}, async () => {
      const roomIds = sql.param(members.map(({ roomId }) => roomId))
      const userIds = sql.param(members.map(({ userId }) => userId))
      const seen = await db
        .update(partyMember)
        .set({ lastSeenAt: sql`now()` })
        .from(partyRoom)
        .where(
          and(
            eq(partyRoom.id, partyMember.roomId),
            eq(partyRoom.isActive, true),
            sql`(${partyMember.roomId}, ${partyMember.userId}) in (select * from unnest(${roomIds}::int[], ${userIds}::text[]))`
          )
        )
        .returning({ roomId: partyMember.roomId, userId: partyMember.userId })
      const rooms = [...new Set(seen.map(({ roomId }) => roomId))]
      if (rooms.length > 0)
        await db
          .update(partyRoom)
          .set({ lastActivityAt: sql`now()` })
          .where(inArray(partyRoom.id, rooms))
      return seen
    })
  },
}
