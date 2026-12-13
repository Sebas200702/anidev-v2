/**
 * Data access for the members of a party room.
 *
 * @module domains/party/repositories/member/repository
 * @remarks
 * Takes the internal room id: callers resolve it from the public `code` first.
 * The database guarantees one host per room (partial unique index) and one row
 * per user (`UNIQUE(room_id, user_id)`).
 */
import { db } from '@db/client'
import { partyMember } from '@db/schemas/party-member'
import { partyRoom } from '@db/schemas/party-room'
import { and, asc, eq, ne, sql } from 'drizzle-orm'
import type { PartyMemberRole } from '@party/types'
import { dbError } from '@shared/errors/db-errors'
import type { JoinResult, LeaveResult, PartyMemberView } from './types'

export const memberRepository = {
  /** Adds the user as a listener; an existing member keeps their role. */
  async join(roomId: number, userId: string): Promise<JoinResult> {
    try {
      const [created] = await db
        .insert(partyMember)
        .values({ roomId, userId, role: 'listener' })
        .onConflictDoNothing({
          target: [partyMember.roomId, partyMember.userId],
        })
        .returning({ role: partyMember.role })
      if (created) return { role: created.role, isNew: true }

      const role = await this.findRole(roomId, userId)
      if (!role) throw new Error('Member vanished during join')
      return { role, isNew: false }
    } catch (error) {
      throw dbError('[JOIN_PARTY_ROOM]', { roomId, userId }, error)
    }
  },

  /** The user's role in the room, or `undefined` when they are not a member. */
  async findRole(
    roomId: number,
    userId: string
  ): Promise<PartyMemberRole | undefined> {
    try {
      const rows = await db
        .select({ role: partyMember.role })
        .from(partyMember)
        .where(
          and(eq(partyMember.roomId, roomId), eq(partyMember.userId, userId))
        )
        .limit(1)
      return rows[0]?.role
    } catch (error) {
      throw dbError('[FIND_PARTY_ROLE]', { roomId, userId }, error)
    }
  },

  /** Members, oldest first. */
  async list(roomId: number): Promise<PartyMemberView[]> {
    try {
      return await db
        .select({
          userId: partyMember.userId,
          role: partyMember.role,
          joinedAt: partyMember.joinedAt,
        })
        .from(partyMember)
        .where(eq(partyMember.roomId, roomId))
        .orderBy(asc(partyMember.joinedAt), asc(partyMember.userId))
    } catch (error) {
      throw dbError('[LIST_PARTY_MEMBERS]', { roomId }, error)
    }
  },

  /**
   * Sets a member's role to `dj` or `listener`.
   *
   * @returns `false` when the user is not a member or is the host: the host
   * role only moves through {@link memberRepository.leave}.
   */
  async setRole(
    roomId: number,
    userId: string,
    role: Exclude<PartyMemberRole, 'host'>
  ): Promise<boolean> {
    try {
      const updated = await db
        .update(partyMember)
        .set({ role })
        .where(
          and(
            eq(partyMember.roomId, roomId),
            eq(partyMember.userId, userId),
            ne(partyMember.role, 'host')
          )
        )
        .returning({ userId: partyMember.userId })
      return updated.length > 0
    } catch (error) {
      throw dbError('[SET_PARTY_ROLE]', { roomId, userId, role }, error)
    }
  },

  /** Heartbeat: refreshes the member's and the room's activity. */
  async touch(roomId: number, userId: string): Promise<boolean> {
    try {
      return await db.transaction(async (tx) => {
        const updated = await tx
          .update(partyMember)
          .set({ lastSeenAt: sql`now()` })
          .where(
            and(eq(partyMember.roomId, roomId), eq(partyMember.userId, userId))
          )
          .returning({ userId: partyMember.userId })
        if (updated.length === 0) return false
        await tx
          .update(partyRoom)
          .set({ lastActivityAt: sql`now()` })
          .where(eq(partyRoom.id, roomId))
        return true
      })
    } catch (error) {
      throw dbError('[TOUCH_PARTY_MEMBER]', { roomId, userId }, error)
    }
  },

  /**
   * Removes the member.
   *
   * @remarks
   * Runs under a row lock on the room so two members leaving at once cannot
   * both inspect a stale member list. If the host leaves, the oldest remaining
   * member becomes host; if nobody remains, the room is closed.
   */
  async leave(roomId: number, userId: string): Promise<LeaveResult> {
    try {
      return await db.transaction(async (tx) => {
        await tx
          .select({ id: partyRoom.id })
          .from(partyRoom)
          .where(eq(partyRoom.id, roomId))
          .for('update')

        const removed = await tx
          .delete(partyMember)
          .where(
            and(eq(partyMember.roomId, roomId), eq(partyMember.userId, userId))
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
          .set({ role: 'host' })
          .where(
            and(
              eq(partyMember.roomId, roomId),
              eq(partyMember.userId, next.userId)
            )
          )
        return { wasMember: true, newHostId: next.userId, isClosed: false }
      })
    } catch (error) {
      throw dbError('[LEAVE_PARTY_ROOM]', { roomId, userId }, error)
    }
  },

  /** Ends the room. @returns `false` when it was already closed. */
  async closeRoom(roomId: number): Promise<boolean> {
    try {
      const updated = await db
        .update(partyRoom)
        .set({ isActive: false })
        .where(and(eq(partyRoom.id, roomId), eq(partyRoom.isActive, true)))
        .returning({ id: partyRoom.id })
      return updated.length > 0
    } catch (error) {
      throw dbError('[CLOSE_PARTY_ROOM]', { roomId }, error)
    }
  },
}
