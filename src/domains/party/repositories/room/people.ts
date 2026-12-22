/**
 * Who is inside each room, for previews of many rooms at once.
 *
 * @module domains/party/repositories/room/people
 */
import { db } from '@db/client'
import { user } from '@db/schemas/auth-schema'
import { partyMember } from '@db/schemas/party-member'
import { partyRoom } from '@db/schemas/party-room'
import { profile } from '@db/schemas/profile'
import { ROOM_PREVIEW_PEOPLE } from '@party/constants'
import { MEMBER_AVATAR } from '@party/repositories/member/views'
import { wrapDb } from '@shared/errors/db-errors'
import { and, asc, desc, eq, inArray, lte, sql } from 'drizzle-orm'
import { PUBLIC_PARTY_ROOM_COLUMNS } from './columns'
import type { PublicPartyRoom, RoomPeople } from './types'

export const roomPeopleRepository = {
  /** Member count and the first few people (host first) of each room. */
  async forRooms(codes: readonly string[]): Promise<Map<string, RoomPeople>> {
    if (codes.length === 0) return new Map()
    return wrapDb('[PARTY_ROOM_PEOPLE]', { count: codes.length }, async () => {
      const ranked = db
        .select({
          code: partyRoom.code,
          name: user.name,
          avatar: MEMBER_AVATAR.as('avatar'),
          total: sql<number>`count(*) over (partition by ${partyMember.roomId})`
            .mapWith(Number)
            .as('total'),
          place: sql<number>`row_number() over (
            partition by ${partyMember.roomId}
            order by ${partyMember.role} = 'host' desc, ${partyMember.joinedAt}
          )`
            .mapWith(Number)
            .as('place'),
        })
        .from(partyMember)
        .innerJoin(partyRoom, eq(partyRoom.id, partyMember.roomId))
        .innerJoin(user, eq(user.id, partyMember.userId))
        .leftJoin(profile, eq(profile.userId, partyMember.userId))
        .where(inArray(partyRoom.code, [...codes]))
        .as('ranked')
      const rows = await db
        .select()
        .from(ranked)
        .where(lte(ranked.place, ROOM_PREVIEW_PEOPLE))
        .orderBy(asc(ranked.code), asc(ranked.place))

      const rooms = new Map<string, RoomPeople>()
      for (const { code, total, name, avatar } of rows) {
        const room = rooms.get(code) ?? { memberCount: total, people: [] }
        room.people.push({ name, avatar })
        rooms.set(code, room)
      }
      return rooms
    })
  },

  /** Active rooms the user is inside, latest joined first. */
  async listForMember(userId: string): Promise<PublicPartyRoom[]> {
    return wrapDb('[LIST_MY_PARTY_ROOMS]', { userId }, async () => {
      return await db
        .select(PUBLIC_PARTY_ROOM_COLUMNS)
        .from(partyMember)
        .innerJoin(partyRoom, eq(partyRoom.id, partyMember.roomId))
        .where(
          and(eq(partyMember.userId, userId), eq(partyRoom.isActive, true))
        )
        .orderBy(desc(partyMember.joinedAt))
        .limit(ROOM_PREVIEW_PEOPLE)
    })
  },
}
