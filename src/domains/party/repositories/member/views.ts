/**
 * Members with the name and picture the rest of the room sees.
 *
 * @module domains/party/repositories/member/views
 */
import { db } from '@db/client'
import { user } from '@db/schemas/auth-schema'
import { partyMember } from '@db/schemas/party-member'
import { profile } from '@db/schemas/profile'
import { and, asc, eq, sql } from 'drizzle-orm'
import type { PartyMemberView } from './types'

/** The profile picture wins over the account's, as in the site header. */
export const MEMBER_AVATAR = sql<
  string | null
>`coalesce(${profile.avatar}, ${user.image})`

/** Members of a room, oldest first, or only `userId`. */
export const selectViews = async (
  roomId: number,
  userId?: string
): Promise<PartyMemberView[]> =>
  await db
    .select({
      userId: partyMember.userId,
      name: user.name,
      avatar: MEMBER_AVATAR,
      role: partyMember.role,
      overrides: partyMember.permissionOverrides,
      canChat: partyMember.canChat,
      joinedAt: partyMember.joinedAt,
    })
    .from(partyMember)
    .innerJoin(user, eq(user.id, partyMember.userId))
    .leftJoin(profile, eq(profile.userId, partyMember.userId))
    .where(
      and(
        eq(partyMember.roomId, roomId),
        userId === undefined ? undefined : eq(partyMember.userId, userId)
      )
    )
    .orderBy(asc(partyMember.joinedAt), asc(partyMember.userId))
