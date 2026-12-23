/**
 * Room and role resolution shared by the room service operations.
 *
 * @module domains/party/services/room-access/service
 */
import { partyRoomClosed, partyRoomNotFound } from '@party/errors'
import { resolvePermissions } from '@party/policies/permissions'
import { partyRoomPolicies } from '@party/policies/room'
import {
  memberAdminRepository,
  memberRepository,
} from '@party/repositories/member'
import { roomRepository } from '@party/repositories/room'
import type {
  PartyMemberRole,
  PartyPermission,
  PartyPermissionLevels,
} from '@party/types'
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

/** 403 unless the caller is the host. */
export const requireHost = async (
  roomId: number,
  userId: string
): Promise<void> => {
  const role = await requireMemberRole(roomId, userId)
  if (!partyRoomPolicies.canManage(role)) {
    throw authForbidden({ reason: 'host_only' })
  }
}

/** What the caller may do in the room; 403 when they are not a member. */
export const requirePermissions = async (
  room: Pick<Awaited<ReturnType<typeof resolveRoom>>, 'id' | 'rolePermissions'>,
  userId: string
): Promise<PartyPermissionLevels> => {
  const access = await memberAdminRepository.findAccess(room.id, userId)
  if (!access) throw authForbidden({ reason: 'not_a_member' })
  return resolvePermissions(access.role, room.rolePermissions, access.overrides)
}

/** The 403 of a member who may not do it, or has to ask for it first. */
export const missingPermission = (
  permission: PartyPermission,
  levels: PartyPermissionLevels
) =>
  authForbidden({
    reason: levels[permission] === 'ask' ? 'ask_first' : 'missing_permission',
    permission,
  })

/** Strips the internal id and password hash before a room leaves the service. */
export const toPublicRoom = ({
  id: _id,
  passwordHash: _passwordHash,
  ...room
}: Awaited<ReturnType<typeof resolveRoom>>) => room
