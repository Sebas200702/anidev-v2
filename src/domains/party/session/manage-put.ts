/**
 * Sends the change of one person, shown at once and undone on refusal.
 *
 * @module domains/party/session/manage-put
 */
import { PARTY_PERMISSIONS } from '@party/constants'
import type {
  PartyMemberRole,
  PartyPermission,
  PartyPermissionOverrides,
} from '@party/types'
import {
  findMember,
  memberField,
  permissionField,
  permissionKey,
} from './manage-fields'
import { acceptedValue } from './manage-ledger'
import { send } from './manage-send'
import { partySessionStore } from './store'

export type Role = Exclude<PartyMemberRole, 'host'>

const pathOf = (userId: string) => `/members/${encodeURIComponent(userId)}`

/** A role change also drops their own permissions. */
export const putRole = (userId: string, role: Role): Promise<boolean> => {
  const own = findMember(userId)?.overrides ?? {}
  const dropped = PARTY_PERMISSIONS.map((name) =>
    permissionField(userId, name, undefined, {
      isAsked: false,
      isMark: own[name] !== undefined,
    })
  )
  return send(
    [memberField(userId, 'role', role), ...dropped],
    'PATCH',
    pathOf(userId),
    { role },
    () => putRole(userId, role)
  )
}

/**
 * Sends the whole set of their own permissions.
 *
 * @param named - Those the change is about, besides whatever differs
 */
export const putOverrides = (
  userId: string,
  overrides: PartyPermissionOverrides,
  named: readonly PartyPermission[] = []
): Promise<boolean> => {
  const { code } = partySessionStore.getState()
  const own = findMember(userId)?.overrides ?? {}
  const fields = PARTY_PERMISSIONS.map((name) => {
    const value = overrides[name]
    const key = `${code}:${permissionKey(userId, name)}`
    const isAsked =
      named.includes(name) || value !== acceptedValue(key, own[name])
    return permissionField(userId, name, value, { isAsked, isMark: isAsked })
  })
  return send(fields, 'PATCH', pathOf(userId), { overrides }, (keys) => {
    const next = { ...findMember(userId)?.overrides }
    const again = PARTY_PERMISSIONS.filter((name) =>
      keys.has(permissionKey(userId, name))
    )
    for (const name of again) {
      const value = overrides[name]
      if (value === undefined) delete next[name]
      else next[name] = value
    }
    return putOverrides(userId, next, again)
  })
}

export const putChat = (userId: string, canChat: boolean): Promise<boolean> =>
  send(
    [memberField(userId, 'canChat', canChat)],
    'PATCH',
    pathOf(userId),
    { canChat },
    () => putChat(userId, canChat)
  )
