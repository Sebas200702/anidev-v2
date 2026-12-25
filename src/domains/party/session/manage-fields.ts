/**
 * The fields of one person that the host changes.
 *
 * @module domains/party/session/manage-fields
 */
import type { Field } from './manage-ledger'
import { partySessionStore } from './store'
import type { PartyMember } from './types'

export const findMember = (userId: string) =>
  partySessionStore.getState().members.find((one) => one.userId === userId)

const patchMember = (
  userId: string,
  change: (member: PartyMember) => PartyMember
) =>
  partySessionStore.setState(({ members }) => ({
    members: members.map((one) => (one.userId === userId ? change(one) : one)),
  }))

type Intent = Pick<Field, 'isAsked' | 'isMark'>

const ASKED: Intent = { isAsked: true, isMark: true }

/** Their role or their chat. */
export const memberField = (
  userId: string,
  name: 'role' | 'canChat',
  value: unknown,
  intent: Intent = ASKED
): Field => ({
  key: `${name}:${userId}`,
  value,
  ...intent,
  read: () => findMember(userId)?.[name],
  write: (next) =>
    patchMember(userId, (member) => ({ ...member, [name]: next })),
})

export const permissionKey = (userId: string, name: string) =>
  `permission:${userId}:${name}`

/** One of their own permissions; `undefined` is what the role has. */
export const permissionField = (
  userId: string,
  name: keyof PartyMember['overrides'],
  value: unknown,
  intent: Intent
): Field => ({
  key: permissionKey(userId, name),
  value,
  ...intent,
  read: () => findMember(userId)?.overrides[name],
  write: (next) =>
    patchMember(userId, (member) => {
      const { [name]: _old, ...others } = member.overrides
      const overrides =
        next === undefined ? others : { ...others, [name]: next }
      return { ...member, overrides: overrides as PartyMember['overrides'] }
    }),
})
