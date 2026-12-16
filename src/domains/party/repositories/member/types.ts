/**
 * Types of the member repository.
 *
 * @module domains/party/repositories/member/types
 */
import type { PartyMemberRole } from '@party/types'

/** A member as shown to the other members of the room. */
export interface PartyMemberView {
  userId: string
  role: PartyMemberRole
  joinedAt: Date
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
