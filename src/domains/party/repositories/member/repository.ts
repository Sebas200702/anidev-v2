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
import { and, eq, ne, sql } from 'drizzle-orm'
import type { PartyMemberRole } from '@party/types'
import { wrapDb } from '@shared/errors/db-errors'
import { leaveRoom } from './leave'
import { selectViews } from './views'
import type { JoinResult, LeaveResult, PartyMemberView } from './types'

export const memberRepository = {
  /** Adds the user as a listener; an existing member keeps their role. */
  async join(roomId: number, userId: string): Promise<JoinResult> {
    return wrapDb('[JOIN_PARTY_ROOM]', { roomId, userId }, async () => {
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
    })
  },

  /** The user's role in the room, or `undefined` when they are not a member. */
  async findRole(
    roomId: number,
    userId: string
  ): Promise<PartyMemberRole | undefined> {
    return wrapDb('[FIND_PARTY_ROLE]', { roomId, userId }, async () => {
      const rows = await db
        .select({ role: partyMember.role })
        .from(partyMember)
        .where(
          and(eq(partyMember.roomId, roomId), eq(partyMember.userId, userId))
        )
        .limit(1)
      return rows[0]?.role
    })
  },

  /** Members, oldest first. */
  async list(roomId: number): Promise<PartyMemberView[]> {
    return wrapDb('[LIST_PARTY_MEMBERS]', { roomId }, () => selectViews(roomId))
  },

  /** One member as the others see them. */
  async findView(
    roomId: number,
    userId: string
  ): Promise<PartyMemberView | undefined> {
    return wrapDb('[FIND_PARTY_MEMBER]', { roomId, userId }, async () => {
      const rows = await selectViews(roomId, userId)
      return rows[0]
    })
  },

  /**
   * Sets a member's role to `dj` or `listener`, dropping their own changes.
   *
   * @returns `false` when the user is not a member or is the host: the host
   * role moves when they leave or hand the room over.
   */
  async setRole(
    roomId: number,
    userId: string,
    role: Exclude<PartyMemberRole, 'host'>
  ): Promise<boolean> {
    return wrapDb('[SET_PARTY_ROLE]', { roomId, userId, role }, async () => {
      const updated = await db
        .update(partyMember)
        .set({ role, permissionOverrides: {} })
        .where(
          and(
            eq(partyMember.roomId, roomId),
            eq(partyMember.userId, userId),
            ne(partyMember.role, 'host')
          )
        )
        .returning({ userId: partyMember.userId })
      return updated.length > 0
    })
  },

  /** Heartbeat: refreshes the member's and the room's activity. */
  async touch(roomId: number, userId: string): Promise<boolean> {
    return wrapDb('[TOUCH_PARTY_MEMBER]', { roomId, userId }, async () => {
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
    })
  },

  /**
   * Removes the member.
   *
   * @remarks
   * Runs under a row lock on the room so two members leaving at once cannot
   * both inspect a stale member list. If the host leaves, the oldest remaining
   * member becomes host; if nobody remains, the room is closed.
   * `isOnlyIfStale` spares someone who was heard of again meanwhile.
   */
  async leave(
    roomId: number,
    userId: string,
    isOnlyIfStale = false
  ): Promise<LeaveResult> {
    return wrapDb('[LEAVE_PARTY_ROOM]', { roomId, userId }, async () => {
      return await leaveRoom(roomId, userId, isOnlyIfStale)
    })
  },

  /** Ends the room. @returns `false` when it was already closed. */
  async closeRoom(roomId: number): Promise<boolean> {
    return wrapDb('[CLOSE_PARTY_ROOM]', { roomId }, async () => {
      const updated = await db
        .update(partyRoom)
        .set({ isActive: false })
        .where(and(eq(partyRoom.id, roomId), eq(partyRoom.isActive, true)))
        .returning({ id: partyRoom.id })
      return updated.length > 0
    })
  },
}
