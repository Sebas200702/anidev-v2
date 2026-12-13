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
import { and, desc, eq } from 'drizzle-orm'
import { MAX_ROOM_CODE_ATTEMPTS } from '@party/constants'
import { generateRoomCode } from '@party/utils/room-code'
import { dbError } from '@shared/errors/db-errors'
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
   * A code collision is resolved by retrying with a fresh code
   * (`ON CONFLICT DO NOTHING`), not by catching a driver error.
   */
  async create(input: CreatePartyRoomInput): Promise<PublicPartyRoom> {
    const { ownerId, name, accessType, passwordHash } = input
    try {
      return await db.transaction(async (tx) => {
        for (let attempt = 0; attempt < MAX_ROOM_CODE_ATTEMPTS; attempt++) {
          const [created] = await tx
            .insert(partyRoom)
            .values({
              code: generateRoomCode(),
              ownerId,
              name,
              accessType,
              passwordHash,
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
    } catch (error) {
      throw dbError('[CREATE_PARTY_ROOM]', { ownerId }, error)
    }
  },

  /** Public view of a room by code, or `undefined`. */
  async findPublicByCode(code: string): Promise<PublicPartyRoom | undefined> {
    try {
      const rows = await db
        .select(PUBLIC_PARTY_ROOM_COLUMNS)
        .from(partyRoom)
        .where(eq(partyRoom.code, code))
        .limit(1)
      return rows[0]
    } catch (error) {
      throw dbError('[FIND_PARTY_ROOM]', { code }, error)
    }
  },

  /** Room plus its password hash, for server-side join authorization only. */
  async findWithSecretByCode(
    code: string
  ): Promise<PartyRoomWithSecret | undefined> {
    try {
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
    } catch (error) {
      throw dbError('[FIND_PARTY_ROOM_SECRET]', { code }, error)
    }
  },

  /** Active public rooms, newest first. */
  async listPublicActive(limit: number): Promise<PublicPartyRoom[]> {
    try {
      return await db
        .select(PUBLIC_PARTY_ROOM_COLUMNS)
        .from(partyRoom)
        .where(
          and(eq(partyRoom.isActive, true), eq(partyRoom.accessType, 'public'))
        )
        .orderBy(desc(partyRoom.createdAt), desc(partyRoom.id))
        .limit(limit)
    } catch (error) {
      throw dbError('[LIST_PARTY_ROOMS]', { limit }, error)
    }
  },
}
