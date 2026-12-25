/**
 * The questions before a change of the room that would lose something.
 *
 * @module domains/party/session/manage-ask
 */
import { confirmAction, type ConfirmOptions } from '@components/confirm'
import { changedPermissions } from '@party/policies/permissions'
import {
  LISTENER_PRESETS,
  type ListenerPresetId,
  matchPreset,
} from '@party/policies/presets'
import type { PartyMemberRole } from '@party/types'
import {
  closeRoom,
  makeHost,
  removeMember,
  resetMemberLevels,
  setMemberRole,
  setRoleLevels,
} from './manage'
import { nameOf } from './selectors'
import { partySessionStore } from './store'

/** The control just pressed, for the question to point at. */
const pressed = (): HTMLElement | undefined => {
  const active = globalThis.document?.activeElement
  return active && active !== document.body
    ? (active as HTMLElement)
    : undefined
}

const ask = async (options: ConfirmOptions): Promise<boolean> => {
  const { code } = partySessionStore.getState()
  const answer = await confirmAction({ anchor: pressed(), ...options })
  return answer !== null && partySessionStore.getState().code === code
}

/** How many permissions of their own the person would lose. */
const countOwn = (userId: string): number => {
  const { members, rolePermissions } = partySessionStore.getState()
  const member = members.find((one) => one.userId === userId)
  if (!member) return 0
  const { role, overrides } = member
  return changedPermissions(role, rolePermissions, overrides).length
}

const sayLost = (total: number) =>
  `${total} ${total === 1 ? 'permission' : 'permissions'} of their own will be lost.`

export const changeMemberRole = async (
  userId: string,
  role: Exclude<PartyMemberRole, 'host'>
): Promise<void> => {
  const own = countOwn(userId)
  const name = nameOf(partySessionStore.getState(), userId)
  const isAgreed =
    own === 0 ||
    (await ask({
      title: `Make ${name} ${role === 'dj' ? 'a DJ' : 'a listener'}?`,
      body: sayLost(own),
      confirmLabel: 'Change role',
    }))
  if (isAgreed) await setMemberRole(userId, role)
}

export const resetPermissions = async (userId: string): Promise<void> => {
  const own = countOwn(userId)
  if (own === 0) return
  const name = nameOf(partySessionStore.getState(), userId)
  const isAgreed = await ask({
    title: `Reset ${name}'s permissions?`,
    body: sayLost(own),
    confirmLabel: 'Reset',
  })
  if (isAgreed) await resetMemberLevels(userId)
}

export const applyListenerPreset = async (
  id: ListenerPresetId
): Promise<void> => {
  const preset = LISTENER_PRESETS.find((entry) => entry.id === id)
  if (!preset) return
  const { listener } = partySessionStore.getState().rolePermissions
  const isAgreed =
    matchPreset(listener) !== undefined ||
    (await ask({
      title: `Apply "${preset.title}"?`,
      body: 'Your own mix for listeners will be replaced.',
      confirmLabel: 'Apply',
    }))
  if (isAgreed) await setRoleLevels({ listener: preset.levels })
}

export const handOverRoom = async (
  userId: string,
  anchor?: HTMLElement
): Promise<void> => {
  const name = nameOf(partySessionStore.getState(), userId)
  const isAgreed = await ask({
    anchor: anchor ?? pressed(),
    title: `Hand the room to ${name}?`,
    body: 'Only they can give it back.',
    confirmLabel: 'Make host',
    tone: 'default',
  })
  if (isAgreed) await makeHost(userId)
}

export const takeOutMember = async (
  userId: string,
  anchor?: HTMLElement
): Promise<void> => {
  const name = nameOf(partySessionStore.getState(), userId)
  const isAgreed = await ask({
    anchor: anchor ?? pressed(),
    title: `Remove ${name} for good?`,
    body: 'They cannot come back to this room.',
    confirmLabel: 'Remove',
  })
  if (isAgreed) await removeMember(userId)
}

export const closeForEveryone = async (anchor?: HTMLElement): Promise<void> => {
  const total = partySessionStore.getState().members.length
  const isAgreed = await ask({
    anchor: anchor ?? pressed(),
    title: 'Close the room for everyone?',
    body: `${total} ${total === 1 ? 'person leaves' : 'people leave'} it.`,
    confirmLabel: 'Close room',
  })
  if (isAgreed) await closeRoom()
}
