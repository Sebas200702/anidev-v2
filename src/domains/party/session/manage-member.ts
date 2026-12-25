/**
 * What the host changes about one person.
 *
 * @module domains/party/session/manage-member
 * @remarks
 * Every change shows at once, is undone on screen when the server refuses it,
 * and can be undone by hand once it went through.
 */
import type {
  PartyMemberRole,
  PartyPermission,
  PartyPermissionLevel,
  PartyPermissionOverrides,
} from '@party/types'
import { sayDone } from './manage-toasts'
import { send } from './manage-send'
import { nameOf } from './selectors'
import { partySessionStore } from './store'
import type { PartyMember } from './types'

type Role = Exclude<PartyMemberRole, 'host'>

const findMember = (userId: string) =>
  partySessionStore.getState().members.find((one) => one.userId === userId)

const editMember = async (
  userId: string,
  change: Partial<PartyMember>,
  body: unknown,
  retry: () => unknown
): Promise<boolean> => {
  const before = partySessionStore.getState().members
  const swap = (member: PartyMember) =>
    member.userId === userId ? { ...member, ...change } : member
  const after = before.map(swap)
  partySessionStore.setState({ members: after })
  const isOk = await send(
    'PATCH',
    `/members/${encodeURIComponent(userId)}`,
    body,
    retry
  )
  // Someone else's news may have arrived meanwhile; only undo our own.
  if (!isOk && partySessionStore.getState().members === after)
    partySessionStore.setState({ members: before })
  return isOk
}

const putRole = (userId: string, role: Role): Promise<boolean> =>
  editMember(userId, { role, overrides: {} }, { role }, () =>
    putRole(userId, role)
  )

const putOverrides = (
  userId: string,
  overrides: PartyPermissionOverrides
): Promise<boolean> =>
  editMember(userId, { overrides }, { overrides }, () =>
    putOverrides(userId, overrides)
  )

/** Gives back the role and the own permissions of before. */
const restore = async (
  userId: string,
  { role, overrides }: Pick<PartyMember, 'role' | 'overrides'>
): Promise<void> => {
  if (role === 'host') return
  if (findMember(userId)?.role !== role) {
    if (!(await putRole(userId, role))) return
    if (Object.keys(overrides).length === 0) return
  }
  await putOverrides(userId, overrides)
}

/** Makes someone a DJ or a listener; their own changes go away. */
export const setMemberRole = async (
  userId: string,
  role: Role
): Promise<void> => {
  const before = findMember(userId)
  if (!before || before.role === role) return
  if (!(await putRole(userId, role))) return
  sayDone(
    `party-role-${userId}`,
    `${before.name} is ${role === 'dj' ? 'a DJ' : 'a listener'} now`,
    () => restore(userId, before)
  )
}

const changeOverrides = async (
  userId: string,
  overrides: PartyPermissionOverrides,
  title: (name: string) => string
): Promise<void> => {
  const before = findMember(userId)
  if (!before) return
  if (!(await putOverrides(userId, overrides))) return
  const name = nameOf(partySessionStore.getState(), userId)
  sayDone(`party-levels-${userId}`, title(name), () => restore(userId, before))
}

/** Changes one permission of one person. */
export const setMemberLevel = (
  member: PartyMember,
  permission: PartyPermission,
  level: PartyPermissionLevel
) => {
  const { rolePermissions } = partySessionStore.getState()
  const current = findMember(member.userId) ?? member
  const { [permission]: _previous, ...others } = current.overrides
  const isLikeRole =
    current.role !== 'host' &&
    rolePermissions[current.role][permission] === level
  return changeOverrides(
    member.userId,
    isLikeRole ? others : { ...others, [permission]: level },
    (name) => `${name}'s permissions changed`
  )
}

/** Leaves someone with exactly what their role has. */
export const resetMemberLevels = (userId: string) =>
  changeOverrides(
    userId,
    {},
    (name) => `${name} has the role's permissions again`
  )

/** Lets someone write in the chat, or mutes them. */
export const setMemberChat = async (
  userId: string,
  canChat: boolean
): Promise<void> => {
  await editMember(userId, { canChat }, { canChat }, () =>
    setMemberChat(userId, canChat)
  )
}
