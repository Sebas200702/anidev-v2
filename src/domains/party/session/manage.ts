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
import { PARTY_PERMISSIONS } from '@party/constants'
import type { PartyChatMode, PartyRolePermissionsChange } from '@party/types'
import { permissionKey } from './manage-fields'
import type { Field } from './manage-ledger'
import { putChatMode, putRules } from './manage-rules'
import { send } from './manage-send'
import { sayDone } from './manage-toasts'
import { nameOf } from './selectors'
import { partySessionStore } from './store'
import { clientText } from '@shared/i18n/translate/client'

export {
  resetMemberLevels,
  setMemberChat,
  setMemberLevel,
  setMemberRole,
} from './manage-member'

/** A change with nothing on screen to show or take back. */
const once = (key: string): Field => ({ key, isAsked: true, isMark: true })

/** Hands the room over. */
export const makeHost = (userId: string): Promise<boolean> =>
  send([once('host')], 'POST', '/host', { userId }, () => makeHost(userId))

/** Takes someone out for good. */
export const removeMember = async (userId: string): Promise<boolean> => {
  const name = nameOf(partySessionStore.getState(), userId)
  // Whatever was still being changed about them no longer matters.
  const replaced = [
    `role:${userId}`,
    `canChat:${userId}`,
    ...PARTY_PERMISSIONS.map((one) => permissionKey(userId, one)),
  ].map((key) => ({ key, isAsked: false, isMark: true }))
  const isOk = await send(
    [once(`member:${userId}`), ...replaced],
    'DELETE',
    `/members/${encodeURIComponent(userId)}`,
    undefined,
    () => removeMember(userId)
  )
  if (isOk)
    toast({
      kind: 'removed',
      title: clientText('{name} was removed', { name }),
    })
  return isOk
}

/** Ends the room for everybody. */
export const closeRoom = (): Promise<boolean> =>
  send([once('close')], 'POST', '/close', undefined, closeRoom)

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
  if (await putRules(change))
    sayDone('party-rules', clientText('Room permissions changed'), () =>
      putRules(before)
    )
}

/** Decides who may write in the chat. */
export const setChatMode = async (chatMode: PartyChatMode): Promise<void> => {
  await putChatMode(chatMode)
}
