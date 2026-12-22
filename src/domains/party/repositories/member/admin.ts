/**
 * What the host does to the people of a room: permissions, hand-over, removal.
 *
 * @module domains/party/repositories/member/admin
 * @remarks
 * Every write leaves the host row alone unless it moves the role, so the
 * database's one-host rule holds after each transaction.
 */
import { db } from '@db/client'
import { partyMember } from '@db/schemas/party-member'
import { partyRemoval } from '@db/schemas/party-removal'
import { partyRoom } from '@db/schemas/party-room'
import type { PartyPermissionOverrides } from '@party/types'
import { wrapDb } from '@shared/errors/db-errors'
import { and, eq, ne } from 'drizzle-orm'
import type { MemberAccess, RoomRules } from './types'

const memberIs = (roomId: number, userId: string) =>
  and(eq(partyMember.roomId, roomId), eq(partyMember.userId, userId))

export const memberAdminRepository = {
  /** Role and personal permission changes, or `undefined` for a stranger. */
  async findAccess(
    roomId: number,
    userId: string
  ): Promise<MemberAccess | undefined> {
    return wrapDb('[FIND_PARTY_ACCESS]', { roomId, userId }, async () => {
      const rows = await db
        .select({
          role: partyMember.role,
          overrides: partyMember.permissionOverrides,
        })
        .from(partyMember)
        .where(memberIs(roomId, userId))
        .limit(1)
      return rows[0]
    })
  },

  /** Replaces a member's changes. @returns `false` for the host or a stranger. */
  async setOverrides(
    roomId: number,
    userId: string,
    overrides: PartyPermissionOverrides
  ): Promise<boolean> {
    return wrapDb('[SET_PARTY_OVERRIDES]', { roomId, userId }, async () => {
      const updated = await db
        .update(partyMember)
        .set({ permissionOverrides: overrides })
        .where(and(memberIs(roomId, userId), ne(partyMember.role, 'host')))
        .returning({ userId: partyMember.userId })
      return updated.length > 0
    })
  },

  /** Lets a member write in the chat or not. @returns `false` as above. */
  async setCanChat(
    roomId: number,
    userId: string,
    canChat: boolean
  ): Promise<boolean> {
    return wrapDb('[SET_PARTY_CAN_CHAT]', { roomId, userId }, async () => {
      const updated = await db
        .update(partyMember)
        .set({ canChat })
        .where(and(memberIs(roomId, userId), ne(partyMember.role, 'host')))
        .returning({ userId: partyMember.userId })
      return updated.length > 0
    })
  },

  /** Replaces what each role may do and who may write in the chat. */
  async setRules(roomId: number, rules: RoomRules): Promise<void> {
    await wrapDb('[SET_PARTY_RULES]', { roomId }, async () => {
      await db.update(partyRoom).set(rules).where(eq(partyRoom.id, roomId))
    })
  },

  /**
   * Hands the room from its host to another member; the old host becomes a DJ.
   *
   * @returns `false`, changing nothing, when `from` is no longer the host or
   * `to` is not a member.
   */
  async transferHost(
    roomId: number,
    from: string,
    to: string
  ): Promise<boolean> {
    return wrapDb('[TRANSFER_PARTY_HOST]', { roomId, from, to }, async () => {
      return await db.transaction(async (tx) => {
        await tx
          .select({ id: partyRoom.id })
          .from(partyRoom)
          .where(eq(partyRoom.id, roomId))
          .for('update')
        const members = await tx
          .select({ userId: partyMember.userId, role: partyMember.role })
          .from(partyMember)
          .where(eq(partyMember.roomId, roomId))
        const isHost = members.some(
          (m) => m.userId === from && m.role === 'host'
        )
        if (!isHost || !members.some((m) => m.userId === to)) return false

        // The old host steps down first: two hosts never exist at once.
        await tx
          .update(partyMember)
          .set({ role: 'dj', permissionOverrides: {} })
          .where(memberIs(roomId, from))
        await tx
          .update(partyMember)
          .set({ role: 'host', permissionOverrides: {} })
          .where(memberIs(roomId, to))
        return true
      })
    })
  },

  /** Takes a member out for good. @returns `false` for the host or a stranger. */
  async remove(roomId: number, userId: string): Promise<boolean> {
    return wrapDb('[REMOVE_PARTY_MEMBER]', { roomId, userId }, async () => {
      return await db.transaction(async (tx) => {
        const removed = await tx
          .delete(partyMember)
          .where(and(memberIs(roomId, userId), ne(partyMember.role, 'host')))
          .returning({ userId: partyMember.userId })
        if (removed.length === 0) return false
        await tx
          .insert(partyRemoval)
          .values({ roomId, userId })
          .onConflictDoNothing()
        return true
      })
    })
  },

  /** Whether the host took this person out of the room. */
  async wasRemoved(roomId: number, userId: string): Promise<boolean> {
    return wrapDb('[FIND_PARTY_REMOVAL]', { roomId, userId }, async () => {
      const rows = await db
        .select({ userId: partyRemoval.userId })
        .from(partyRemoval)
        .where(
          and(eq(partyRemoval.roomId, roomId), eq(partyRemoval.userId, userId))
        )
        .limit(1)
      return rows.length > 0
    })
  },
}
