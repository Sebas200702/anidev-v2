/**
 * What the host decides about the room, and who is in it.
 *
 * @module domains/party/session/manage
 * @remarks
 * The room's own event confirms every change for everybody. Changes of one
 * person live in `manage-member.ts`, the questions before them in
 * `manage-ask.ts`.
 */
import { toast } from '@components/toaster'
import type {
  PartyChatMode,
  PartyRolePermissions,
  PartyRolePermissionsChange,
} from '@party/types'
import { send } from './manage-send'
import { sayDone } from './manage-toasts'
import { nameOf } from './selectors'
import { partySessionStore } from './store'
import type { PartySessionState } from './types'

export {
  resetMemberLevels,
  setMemberChat,
  setMemberLevel,
  setMemberRole,
} from './manage-member'

/** Hands the room over. */
export const makeHost = (userId: string): Promise<boolean> =>
  send('host', 'POST', '/host', { userId }, () => makeHost(userId))

/** Takes someone out for good. */
export const removeMember = async (userId: string): Promise<boolean> => {
  const name = nameOf(partySessionStore.getState(), userId)
  const isOk = await send(
    `member:${userId}`,
    'DELETE',
    `/members/${encodeURIComponent(userId)}`,
    undefined,
    () => removeMember(userId)
  )
  if (isOk) toast({ kind: 'removed', title: `${name} was removed` })
  return isOk
}

/** Ends the room for everybody. */
export const closeRoom = (): Promise<boolean> =>
  send('close', 'POST', '/close', undefined, closeRoom)

const editRoom = async (
  subject: 'rules' | 'chat-mode',
  change: Partial<Pick<PartySessionState, 'rolePermissions' | 'chatMode'>>,
  body: unknown,
  retry: () => unknown
): Promise<boolean> => {
  const { rolePermissions, chatMode } = partySessionStore.getState()
  partySessionStore.setState(change)
  const isOk = await send(subject, 'PATCH', '', body, retry)
  if (!isOk) partySessionStore.setState({ rolePermissions, chatMode })
  return isOk
}

const putRoleLevels = (
  change: PartyRolePermissionsChange
): Promise<boolean> => {
  const { dj, listener } = partySessionStore.getState().rolePermissions
  const rolePermissions: PartyRolePermissions = {
    dj: { ...dj, ...change.dj },
    listener: { ...listener, ...change.listener },
  }
  const body = { rolePermissions: change }
  return editRoom('rules', { rolePermissions }, body, () =>
    putRoleLevels(change)
  )
}

/** The levels `change` is about to overwrite. */
const earlier = (
  change: PartyRolePermissionsChange
): PartyRolePermissionsChange => {
  const { rolePermissions } = partySessionStore.getState()
  return Object.fromEntries(
    (['dj', 'listener'] as const).flatMap((role) => {
      const names = Object.keys(change[role] ?? {})
      const levels = Object.entries(rolePermissions[role])
      const kept = levels.filter(([name]) => names.includes(name))
      return names.length ? [[role, Object.fromEntries(kept)]] : []
    })
  )
}

/** Changes what the roles may do; what `change` leaves out stays. */
export const setRoleLevels = async (
  change: PartyRolePermissionsChange
): Promise<void> => {
  const before = earlier(change)
  if (await putRoleLevels(change))
    sayDone('party-rules', 'Room permissions changed', () =>
      putRoleLevels(before)
    )
}

/** Decides who may write in the chat. */
export const setChatMode = async (chatMode: PartyChatMode): Promise<void> => {
  await editRoom('chat-mode', { chatMode }, { chatMode }, () =>
    setChatMode(chatMode)
  )
}
