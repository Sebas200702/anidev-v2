/**
 * Shared vocabulary of the party-rooms domain.
 *
 * @module domains/party/types/party-types
 */

/** Who may enter a room: anyone listed, anyone with the code, or code plus password. */
export type PartyAccessType = 'public' | 'invite' | 'password'

/** A member's role inside a room. */
export type PartyMemberRole = 'host' | 'dj' | 'listener'

/**
 * One thing a person may be allowed to do in a room.
 *
 * @remarks
 * `add`, `order` and `remove` are about the queue; `play` (play and pause),
 * `skip` (next and previous), `pick` (choose what plays), `seek` and `rate`
 * are about playback. Managing people and closing the room is host only and
 * not a permission.
 */
export type PartyPermission =
  | 'add'
  | 'order'
  | 'remove'
  | 'play'
  | 'skip'
  | 'pick'
  | 'seek'
  | 'rate'

/** Whether a person does something, has to ask for it first, or may not. */
export type PartyPermissionLevel = 'allow' | 'ask' | 'block'

/** Every permission with its level. */
export type PartyPermissionLevels = Record<
  PartyPermission,
  PartyPermissionLevel
>

/** What each role may do in one room; the host is not listed (everything). */
export type PartyRolePermissions = Record<
  Exclude<PartyMemberRole, 'host'>,
  PartyPermissionLevels
>

/** Changes to some permissions of some roles. */
export type PartyRolePermissionsChange = {
  [Role in keyof PartyRolePermissions]?: Partial<PartyPermissionLevels>
}

/** Who may write in a room's chat: anyone, the host and who they pick, or nobody. */
export type PartyChatMode = 'everyone' | 'picked' | 'off'

/** One person's changes on top of their role. */
export type PartyPermissionOverrides = Partial<PartyPermissionLevels>
