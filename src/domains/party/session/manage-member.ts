/**
 * What the host changes about one person.
 *
 * @module domains/party/session/manage-member
 * @remarks
 * Every change shows at once, is undone on screen when the server refuses it,
 * and can be undone by hand once it went through.
 */
import { dismissToast } from '@components/toaster'
import { PARTY_PERMISSIONS } from '@party/constants'
import type {
  PartyPermission,
  PartyPermissionLevel,
  PartyPermissionOverrides,
} from '@party/types'
import { findMember } from './manage-fields'
import { putChat, putOverrides, putRole, type Role } from './manage-put'
import { sayDone } from './manage-toasts'
import { nameOf } from './selectors'
import { partySessionStore } from './store'
import type { PartyMember } from './types'
import { clientText } from '@shared/i18n/translate/client'

/** Gives back the role and the own permissions of before the role change. */
const restoreRole = async (
  userId: string,
  { role, overrides }: Pick<PartyMember, 'role' | 'overrides'>,
  given: Role
): Promise<void> => {
  const member = findMember(userId)
  // A role given since then stays.
  if (role === 'host' || member?.role !== given) return
  if (!(await putRole(userId, role))) return
  // Those set after the role change stay too.
  const next = { ...overrides, ...member.overrides }
  if (Object.keys(next).length > 0) await putOverrides(userId, next)
}

/** Makes someone a DJ or a listener; their own changes go away. */
export const setMemberRole = async (
  userId: string,
  role: Role
): Promise<void> => {
  const before = findMember(userId)
  if (!before || before.role === role) return
  if (!(await putRole(userId, role))) return
  // A role change drops the own permissions: their Undo is over.
  dismissToast(`party-levels-${userId}`)
  sayDone(
    `party-role-${userId}`,
    clientText(
      role === 'dj' ? '{name} is a DJ now' : '{name} is a listener now',
      { name: before.name }
    ),
    () => restoreRole(userId, before, role)
  )
}

/** Puts back what a change touched, where nothing newer replaced it. */
const restoreOverrides = async (
  userId: string,
  before: Pick<PartyMember, 'role' | 'overrides'>,
  after: PartyPermissionOverrides
): Promise<void> => {
  const member = findMember(userId)
  if (member?.role !== before.role) return
  const next: PartyPermissionOverrides = { ...member.overrides }
  const names = Object.keys({ ...before.overrides, ...after })
  let hasChange = false
  for (const name of names as PartyPermission[]) {
    const old = before.overrides[name]
    if (old === after[name] || next[name] !== after[name]) continue
    if (old === undefined) delete next[name]
    else next[name] = old
    hasChange = true
  }
  if (hasChange) await putOverrides(userId, next)
}

const changeOverrides = async (
  userId: string,
  overrides: PartyPermissionOverrides,
  title: (name: string) => string,
  named: readonly PartyPermission[]
): Promise<void> => {
  const before = findMember(userId)
  if (!before) return
  if (!(await putOverrides(userId, overrides, named))) return
  const name = nameOf(partySessionStore.getState(), userId)
  sayDone(`party-levels-${userId}`, title(name), () =>
    restoreOverrides(userId, before, overrides)
  )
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
    (name) => clientText("{name}'s permissions changed", { name }),
    [permission]
  )
}

/** Leaves someone with exactly what their role has. */
export const resetMemberLevels = (userId: string) =>
  changeOverrides(
    userId,
    {},
    (name) => clientText("{name} has the role's permissions again", { name }),
    PARTY_PERMISSIONS
  )

/** Lets someone write in the chat, or mutes them. */
export const setMemberChat = async (
  userId: string,
  canChat: boolean
): Promise<void> => {
  await putChat(userId, canChat)
}
