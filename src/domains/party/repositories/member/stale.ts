/**
 * Members nobody has heard of for a while.
 *
 * @module domains/party/repositories/member/stale
 * @remarks
 * Times come from the database's own clock. The host is waited for longer:
 * losing the room over a tunnel would be worse than an empty chair.
 */
import { db } from '@db/client'
import { partyMember } from '@db/schemas/party-member'
import { partyRoom } from '@db/schemas/party-room'
import {
  AWAY_GRACE_SECONDS,
  HOST_GRACE_SECONDS,
  MEMBER_GRACE_SECONDS,
} from '@party/constants'
import { wrapDb } from '@shared/errors/db-errors'
import { and, eq, sql } from 'drizzle-orm'

const grace = sql`(case when ${partyMember.role} = 'host' then ${HOST_GRACE_SECONDS}::int else ${MEMBER_GRACE_SECONDS}::int end)`

/** Not seen for longer than their grace. */
export const isStaleMember = sql`${partyMember.lastSeenAt} < now() - make_interval(secs => ${grace})`

export interface StaleMember {
  roomId: number
  code: string
  userId: string
}

export const memberStaleRepository = {
  /** Everyone overdue in open rooms; hosts last, so nobody inherits for a second. */
  async findStale(): Promise<StaleMember[]> {
    return wrapDb('[FIND_STALE_PARTY_MEMBERS]', {}, () =>
      db
        .select({
          roomId: partyMember.roomId,
          code: partyRoom.code,
          userId: partyMember.userId,
        })
        .from(partyMember)
        .innerJoin(partyRoom, eq(partyRoom.id, partyMember.roomId))
        .where(and(eq(partyRoom.isActive, true), isStaleMember))
        .orderBy(sql`(${partyMember.role} = 'host')`)
    )
  },

  /** Leaves the member {@link AWAY_GRACE_SECONDS} before being overdue. */
  async markAway(roomId: number, userId: string): Promise<void> {
    await wrapDb('[MARK_PARTY_MEMBER_AWAY]', { roomId, userId }, () =>
      db
        .update(partyMember)
        .set({
          lastSeenAt: sql`now() - make_interval(secs => ${grace} - ${AWAY_GRACE_SECONDS}::int)`,
        })
        .where(
          and(eq(partyMember.roomId, roomId), eq(partyMember.userId, userId))
        )
    )
  },
}
