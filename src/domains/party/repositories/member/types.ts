/**
 * Types of the member repository.
 *
 * @module domains/party/repositories/member/types
 */
import type {
  PartyChatMode,
  PartyMemberRole,
  PartyPermissionOverrides,
  PartyRolePermissions,
} from '@party/types'

/** A member as shown to the other members of the room. */
export interface PartyMemberView {
  userId: string
  name: string
  avatar: string | null
  role: PartyMemberRole
  /** Their own permission changes, on top of the role. */
  overrides: PartyPermissionOverrides
  /** The host's word on them writing in the chat; `null` follows the room. */
  canChat: boolean | null
  joinedAt: Date
}

/** What decides the permissions of one member. */
export interface MemberAccess {
  role: PartyMemberRole
  overrides: PartyPermissionOverrides
}

/** What the host sets for everybody at once. */
export interface RoomRules {
  rolePermissions: PartyRolePermissions
  chatMode: PartyChatMode
}

/** Outcome of {@link memberRepository.join}. */
export interface JoinResult {
  role: PartyMemberRole
  /** `false` when the user was already a member (their role is kept). */
  isNew: boolean
}

/** Outcome of {@link memberRepository.leave}. */
export interface LeaveResult {
  wasMember: boolean
  /** Set when the leaver was the host and someone else took over. */
  newHostId: string | undefined
  /** `true` when the last member left and the room was closed. */
  isClosed: boolean
}
