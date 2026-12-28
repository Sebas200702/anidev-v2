/**
 * Pure questions about the room state.
 *
 * @module domains/party/session/selectors
 */
import { canWrite } from '@party/policies/chat'
import { resolvePermissions } from '@party/policies/permissions'
import type {
  PartyPermission,
  PartyPermissionLevel,
  PartyPermissionLevels,
} from '@party/types'
import type { PartyMember, PartySessionState } from './types'
import { clientText } from '@shared/i18n/translate/client'

export const selectMe = (state: PartySessionState): PartyMember | undefined =>
  state.members.find((member) => member.userId === state.userId)

export const selectHost = (state: PartySessionState): PartyMember | undefined =>
  state.members.find((member) => member.role === 'host')

/** Who gets the room if the host leaves: whoever has been here the longest. */
export const selectHeir = (state: PartySessionState): PartyMember | undefined =>
  state.members
    .filter((member) => member.role !== 'host')
    .toSorted((a, b) => a.joinedAt.localeCompare(b.joinedAt))[0]

/** What `member` may do in this room. */
export const permissionsOf = (
  member: Pick<PartyMember, 'role' | 'overrides'>,
  { rolePermissions }: Pick<PartySessionState, 'rolePermissions'>
): PartyPermissionLevels =>
  resolvePermissions(member.role, rolePermissions, member.overrides)

/** What this person may do with `permission`; nothing before the snapshot. */
export const levelOf = (
  state: PartySessionState,
  permission: PartyPermission
): PartyPermissionLevel => {
  const me = selectMe(state)
  return me ? permissionsOf(me, state)[permission] : 'block'
}

/** Whether this person may do `permission` without asking. */
export const can = (
  state: PartySessionState,
  permission: PartyPermission
): boolean => levelOf(state, permission) === 'allow'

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
  state.members.find((member) => member.userId === userId)?.name ??
  clientText('Someone')
