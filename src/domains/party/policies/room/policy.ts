/**
 * Authorization rules of a party room.
 *
 * @module domains/party/policies/room/policy
 * @remarks
 * Pure predicates. Denied access surfaces as `authForbidden` from the calling
 * service, a closed room as `partyRoomClosed`.
 */
import type { PartyAccessType, PartyMemberRole } from '@party/types'

export const partyRoomPolicies = {
  /**
   * Whether a member may manage the room: roles, permissions, removing people,
   * handing it over and closing it.
   */
  canManage: (role: PartyMemberRole) => role === 'host',

  /** Whether the room still accepts members. */
  isJoinable: (room: { isActive: boolean }) => room.isActive,

  /** Whether joining needs the room password. */
  requiresPassword: (room: { accessType: PartyAccessType }) =>
    room.accessType === 'password',

  /** Whether the room shows up in the public listing. */
  isListed: (room: { isActive: boolean; accessType: PartyAccessType }) =>
    room.isActive && room.accessType === 'public',
}
