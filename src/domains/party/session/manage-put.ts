/**
 * Sends the change of one person, shown at once and undone on refusal.
 *
 * @module domains/party/session/manage-put
 */
import type { PartyMemberRole, PartyPermissionOverrides } from '@party/types'
import { send } from './manage-send'
import { partySessionStore } from './store'
import type { PartyMember } from './types'

export type Role = Exclude<PartyMemberRole, 'host'>

export const findMember = (userId: string) =>
  partySessionStore.getState().members.find((one) => one.userId === userId)

export const editMember = async (
  subject: string,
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
    subject,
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

export const putRole = (userId: string, role: Role): Promise<boolean> =>
  editMember(
    `member:${userId}`,
    userId,
    { role, overrides: {} },
    { role },
    () => putRole(userId, role)
  )

export const putOverrides = (
  userId: string,
  overrides: PartyPermissionOverrides
): Promise<boolean> =>
  editMember(`member:${userId}`, userId, { overrides }, { overrides }, () =>
    putOverrides(userId, overrides)
  )
