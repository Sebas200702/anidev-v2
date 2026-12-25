/**
 * Sends a change of the room's rules or of its chat.
 *
 * @module domains/party/session/manage-rules
 */
import type {
  PartyChatMode,
  PartyPermission,
  PartyPermissionLevel,
  PartyRolePermissionsChange,
} from '@party/types'
import type { Field } from './manage-ledger'
import { send } from './manage-send'
import { partySessionStore } from './store'

type Role = keyof PartyRolePermissionsChange

const ROLES: readonly Role[] = ['dj', 'listener']

const ruleField = (
  role: Role,
  name: PartyPermission,
  value: PartyPermissionLevel
): Field => ({
  key: `rule:${role}:${name}`,
  value,
  isAsked: true,
  isMark: true,
  read: () => partySessionStore.getState().rolePermissions[role][name],
  write: (next) =>
    partySessionStore.setState(({ rolePermissions }) => ({
      rolePermissions: {
        ...rolePermissions,
        [role]: { ...rolePermissions[role], [name]: next },
      },
    })),
})

const entriesOf = (change: PartyRolePermissionsChange) =>
  ROLES.flatMap((role) =>
    Object.entries(change[role] ?? {}).map(
      ([name, level]) => [role, name as PartyPermission, level] as const
    )
  )

/** Only the rules in `keys`. */
const pick = (
  change: PartyRolePermissionsChange,
  keys: ReadonlySet<string>
): PartyRolePermissionsChange =>
  Object.fromEntries(
    ROLES.flatMap((role) => {
      const kept = Object.entries(change[role] ?? {}).filter(([name]) =>
        keys.has(`rule:${role}:${name}`)
      )
      return kept.length ? [[role, Object.fromEntries(kept)]] : []
    })
  )

export const putRules = (
  change: PartyRolePermissionsChange
): Promise<boolean> =>
  send(
    entriesOf(change).map(([role, name, level]) =>
      ruleField(role, name, level)
    ),
    'PATCH',
    '',
    { rolePermissions: change },
    (keys) => putRules(pick(change, keys))
  )

export const putChatMode = (chatMode: PartyChatMode): Promise<boolean> =>
  send(
    [
      {
        key: 'chat-mode',
        value: chatMode,
        isAsked: true,
        isMark: true,
        read: () => partySessionStore.getState().chatMode,
        write: (next) =>
          partySessionStore.setState({ chatMode: next as PartyChatMode }),
      },
    ],
    'PATCH',
    '',
    { chatMode },
    () => putChatMode(chatMode)
  )
