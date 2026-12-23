/**
 * Leaving a party room: the transactional member removal and host hand-over.
 *
 * @module domains/party/repositories/member/leave
 */
import { db } from '@db/client'
import { partyMember } from '@db/schemas/party-member'
import { partyRoom } from '@db/schemas/party-room'
import { and, asc, eq } from 'drizzle-orm'
import { isStaleMember } from './stale'
import type { LeaveResult } from './types'

/** Removes the member under a row lock on the room; hands the host over. */
export const leaveRoom = (
  roomId: number,
  userId: string,
  isOnlyIfStale = false
): Promise<LeaveResult> =>
  db.transaction(async (tx) => {
    await tx
      .select({ id: partyRoom.id })
      .from(partyRoom)
      .where(eq(partyRoom.id, roomId))
      .for('update')

    const removed = await tx
      .delete(partyMember)
      .where(
        and(
          eq(partyMember.roomId, roomId),
          eq(partyMember.userId, userId),
          isOnlyIfStale ? isStaleMember : undefined
        )
      )
      .returning({ role: partyMember.role })
    const [gone] = removed
    if (!gone) {
      return { wasMember: false, newHostId: undefined, isClosed: false }
    }

    const [next] = await tx
      .select({ userId: partyMember.userId })
      .from(partyMember)
      .where(eq(partyMember.roomId, roomId))
      .orderBy(asc(partyMember.joinedAt), asc(partyMember.userId))
      .limit(1)

    if (!next) {
      await tx
        .update(partyRoom)
        .set({ isActive: false })
        .where(eq(partyRoom.id, roomId))
      return { wasMember: true, newHostId: undefined, isClosed: true }
    }
    if (gone.role !== 'host') {
      return { wasMember: true, newHostId: undefined, isClosed: false }
    }

    await tx
      .update(partyMember)
      .set({ role: 'host', permissionOverrides: {} })
      .where(
        and(eq(partyMember.roomId, roomId), eq(partyMember.userId, next.userId))
      )
    return { wasMember: true, newHostId: next.userId, isClosed: false }
  })
