/**
 * Data access for party rooms.
 *
 * @module domains/party/repositories/room/repository
 * @remarks
 * Rooms are addressed by their public `code`; the serial `id` stays internal.
 * Only {@link roomRepository.findWithSecretByCode} returns the password hash,
 * and only for server-side authorization.
 */
import { db } from '@db/client'
import { partyMember } from '@db/schemas/party-member'
import { partyRoom } from '@db/schemas/party-room'
import { and, count, desc, eq, sql } from 'drizzle-orm'
import {
  MAX_ACTIVE_ROOMS_PER_USER,
  MAX_ROOM_CODE_ATTEMPTS,
} from '@party/constants'
import { partyRoomLimitExceeded } from '@party/errors'
import { generateRoomCode } from '@party/utils/room-code'
import { wrapDb } from '@shared/errors/db-errors'
import { PUBLIC_PARTY_ROOM_COLUMNS } from './columns'
import type {
  CreatePartyRoomInput,
  PartyRoomWithSecret,
  PublicPartyRoom,
} from './types'

export const roomRepository = {
  /**
   * Creates a room and makes its owner the host, atomically.
   *
   * @remarks
   * At most {@link MAX_ACTIVE_ROOMS_PER_USER} active rooms hosted per user, enforced
   * under a per-owner advisory lock (`409 PARTY_ROOM_LIMIT_EXCEEDED`).
   * A code collision is resolved by retrying with a fresh code
   * (`ON CONFLICT DO NOTHING`), not by catching a driver error.
   */
  async create(input: CreatePartyRoomInput): Promise<PublicPartyRoom> {
    const { ownerId, name, accessType, passwordHash, rolePermissions } = input
    const result = await wrapDb(
      '[CREATE_PARTY_ROOM]',
      { ownerId },
      async () => {
        return await db.transaction(async (tx) => {
          // Serializes concurrent creates of one owner so the cap below holds.
          await tx.execute(
            sql`SELECT pg_advisory_xact_lock(hashtext(${`party-room-create:${ownerId}`}))`
          )
          const [owned] = await tx
            .select({ total: count() })
            .from(partyMember)
            .innerJoin(partyRoom, eq(partyRoom.id, partyMember.roomId))
            .where(
              and(
                eq(partyMember.userId, ownerId),
                eq(partyMember.role, 'host'),
                eq(partyRoom.isActive, true)
              )
            )
          if ((owned?.total ?? 0) >= MAX_ACTIVE_ROOMS_PER_USER) {
            return undefined
          }
          for (let attempt = 0; attempt < MAX_ROOM_CODE_ATTEMPTS; attempt++) {
            const [created] = await tx
              .insert(partyRoom)
              .values({
                code: generateRoomCode(),
                ownerId,
                name,
                accessType,
                passwordHash,
                rolePermissions,
              })
              .onConflictDoNothing({ target: partyRoom.code })
              .returning({ id: partyRoom.id, ...PUBLIC_PARTY_ROOM_COLUMNS })
            if (!created) continue

            const { id, ...room } = created
            await tx
              .insert(partyMember)
              .values({ roomId: id, userId: ownerId, role: 'host' })
            return room
          }
          throw new Error('No free room code')
        })
      }
    )
    if (!result) throw partyRoomLimitExceeded(MAX_ACTIVE_ROOMS_PER_USER)
    return result
  },

  /** Public view of a room by code, or `undefined`. */
  async findPublicByCode(code: string): Promise<PublicPartyRoom | undefined> {
    return wrapDb('[FIND_PARTY_ROOM]', { code }, async () => {
      const rows = await db
        .select(PUBLIC_PARTY_ROOM_COLUMNS)
        .from(partyRoom)
        .where(eq(partyRoom.code, code))
        .limit(1)
      return rows[0]
    })
  },

  /** Room plus its password hash, for server-side join authorization only. */
  async findWithSecretByCode(
    code: string
  ): Promise<PartyRoomWithSecret | undefined> {
    return wrapDb('[FIND_PARTY_ROOM_SECRET]', { code }, async () => {
      const rows = await db
        .select({
          id: partyRoom.id,
          passwordHash: partyRoom.passwordHash,
          ...PUBLIC_PARTY_ROOM_COLUMNS,
        })
        .from(partyRoom)
        .where(eq(partyRoom.code, code))
        .limit(1)
      return rows[0]
    })
  },

  /** Active public rooms, newest first. */
  async listPublicActive(limit: number): Promise<PublicPartyRoom[]> {
    return wrapDb('[LIST_PARTY_ROOMS]', { limit }, async () => {
      return await db
        .select(PUBLIC_PARTY_ROOM_COLUMNS)
        .from(partyRoom)
        .where(
          and(eq(partyRoom.isActive, true), eq(partyRoom.accessType, 'public'))
        )
        .orderBy(desc(partyRoom.createdAt), desc(partyRoom.id))
        .limit(limit)
    })
  },
}
