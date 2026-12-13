/**
 * Room and role resolution shared by the room service operations.
 *
 * @module domains/party/services/room/access
 */
import { partyRoomClosed, partyRoomNotFound } from '@party/errors'
import { partyRoomPolicies } from '@party/policies/room'
import { memberRepository } from '@party/repositories/member'
import { roomRepository } from '@party/repositories/room'
import type { PartyMemberRole, PartyRoomAction } from '@party/types'
import { authForbidden } from '@shared/errors/auth-errors'

/** The room with its internal id; 404 when the code is unknown. */
export const resolveRoom = async (code: string) => {
  const room = await roomRepository.findWithSecretByCode(code)
  if (!room) throw partyRoomNotFound(code)
  return room
}

/** Like {@link resolveRoom}, and 409 when the room was closed. */
export const resolveActiveRoom = async (code: string) => {
  const room = await resolveRoom(code)
  if (!partyRoomPolicies.isJoinable(room)) throw partyRoomClosed(code)
  return room
}

/** The caller's role; 403 when they are not a member. */
export const requireMemberRole = async (
  roomId: number,
  userId: string
): Promise<PartyMemberRole> => {
  const role = await memberRepository.findRole(roomId, userId)
  if (!role) throw authForbidden({ reason: 'not_a_member' })
  return role
}

/** The caller's role, and 403 unless it allows `action`. */
export const requireAction = async (
  roomId: number,
  userId: string,
  action: PartyRoomAction
): Promise<PartyMemberRole> => {
  const role = await requireMemberRole(roomId, userId)
  if (!partyRoomPolicies.can(role, action)) {
    throw authForbidden({ reason: 'missing_permission', action })
  }
  return role
}

/** Strips the internal id and password hash before a room leaves the service. */
export const toPublicRoom = ({
  id: _id,
  passwordHash: _passwordHash,
  ...room
}: Awaited<ReturnType<typeof resolveRoom>>) => room
