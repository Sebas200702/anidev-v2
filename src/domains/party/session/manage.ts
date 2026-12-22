/**
 * What the host decides about the room and the people in it.
 *
 * @module domains/party/session/manage
 * @remarks
 * Every change shows at once and is undone when the server refuses it; the
 * room's own event then confirms it for everybody.
 */
import type {
  PartyChatMode,
  PartyMemberRole,
  PartyPermission,
  PartyPermissionLevel,
  PartyRolePermissions,
  PartyRolePermissionsChange,
} from '@party/types'
import { callParty } from './api'
import { tell } from './notices'
import { partySessionStore } from './store'
import type { PartyMember, PartySessionState } from './types'

type Method = 'POST' | 'PATCH' | 'DELETE'

/** Sends a change of the open room; says so when it did not go through. */
const send = async (
  method: Method,
  path: string,
  body?: unknown
): Promise<boolean> => {
  const { code } = partySessionStore.getState()
  const { isOk } = await callParty(method, `/${code}${path}`, body)
  if (!isOk) tell('That did not go through. Try again.')
  return isOk
}

const editMember = async (
  userId: string,
  change: Partial<PartyMember>,
  body: unknown
): Promise<void> => {
  const before = partySessionStore.getState().members
  const swap = (member: PartyMember) =>
    member.userId === userId ? { ...member, ...change } : member
  const after = before.map(swap)
  partySessionStore.setState({ members: after })
  const isOk = await send(
    'PATCH',
    `/members/${encodeURIComponent(userId)}`,
    body
  )
  // Someone else's news may have arrived meanwhile; only undo our own.
  if (!isOk && partySessionStore.getState().members === after)
    partySessionStore.setState({ members: before })
}

/** Makes someone a DJ or a listener; their own changes go away. */
export const setMemberRole = (
  userId: string,
  role: Exclude<PartyMemberRole, 'host'>
) => editMember(userId, { role, overrides: {} }, { role })

/** Changes one permission of one person. */
export const setMemberLevel = (
  member: PartyMember,
  permission: PartyPermission,
  level: PartyPermissionLevel
) => {
  const { rolePermissions } = partySessionStore.getState()
  const { [permission]: _previous, ...others } = member.overrides
  const isLikeRole =
    member.role !== 'host' && rolePermissions[member.role][permission] === level
  const overrides = isLikeRole ? others : { ...others, [permission]: level }
  return editMember(member.userId, { overrides }, { overrides })
}

/** Leaves someone with exactly what their role has. */
export const resetMemberLevels = (userId: string) =>
  editMember(userId, { overrides: {} }, { overrides: {} })

/** Lets someone write in the chat, or mutes them. */
export const setMemberChat = (userId: string, canChat: boolean) =>
  editMember(userId, { canChat }, { canChat })

/** Hands the room over. */
export const makeHost = (userId: string) => send('POST', '/host', { userId })

/** Takes someone out for good. */
export const removeMember = (userId: string) =>
  send('DELETE', `/members/${encodeURIComponent(userId)}`)

/** Ends the room for everybody. */
export const closeRoom = () => send('POST', '/close')

const editRoom = async (
  change: Partial<Pick<PartySessionState, 'rolePermissions' | 'chatMode'>>,
  body: unknown
): Promise<void> => {
  const { rolePermissions, chatMode } = partySessionStore.getState()
  partySessionStore.setState(change)
  if (!(await send('PATCH', '', body)))
    partySessionStore.setState({ rolePermissions, chatMode })
}

/** Changes what the roles may do; what `change` leaves out stays. */
export const setRoleLevels = (change: PartyRolePermissionsChange) => {
  const { dj, listener } = partySessionStore.getState().rolePermissions
  const rolePermissions: PartyRolePermissions = {
    dj: { ...dj, ...change.dj },
    listener: { ...listener, ...change.listener },
  }
  return editRoom({ rolePermissions }, { rolePermissions: change })
}

/** Decides who may write in the chat. */
export const setChatMode = (chatMode: PartyChatMode) =>
  editRoom({ chatMode }, { chatMode })
