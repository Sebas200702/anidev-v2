/**
 * Pure questions about the room state.
 *
 * @module domains/party/session/selectors
 */
import { canWrite } from '@party/policies/chat'
import { resolvePermissions } from '@party/policies/permissions'
import type { PartyPermission } from '@party/types'
import type { PartyMember, PartySessionState } from './types'

export const selectMe = (state: PartySessionState): PartyMember | undefined =>
  state.members.find((member) => member.userId === state.userId)

export const selectHost = (state: PartySessionState): PartyMember | undefined =>
  state.members.find((member) => member.role === 'host')

/** What `member` may do in this room. */
export const permissionsOf = (
  member: Pick<PartyMember, 'role' | 'overrides'>,
  { rolePermissions }: Pick<PartySessionState, 'rolePermissions'>
): PartyPermission[] =>
  resolvePermissions(member.role, rolePermissions, member.overrides)

/** Whether this person may do `permission`; nobody may before the snapshot. */
export const can = (
  state: PartySessionState,
  permission: PartyPermission
): boolean => {
  const me = selectMe(state)
  return me ? permissionsOf(me, state).includes(permission) : false
}

/** Whether this person may write in the chat right now. */
export const canSay = (state: PartySessionState): boolean => {
  const me = selectMe(state)
  return me ? canWrite(me, state.chatMode) : false
}

/** Who queued `uid`: as they are now, or as they were if they left. */
export const adderOf = (
  { items, members }: Pick<PartySessionState, 'items' | 'members'>,
  uid: string
): { name: string; avatar: string | null } | undefined => {
  const item = items[uid]
  return members.find(({ userId }) => userId === item?.addedBy) ?? item?.adder
}

export const nameOf = (state: PartySessionState, userId: string): string =>
  state.members.find((member) => member.userId === userId)?.name ?? 'Someone'
