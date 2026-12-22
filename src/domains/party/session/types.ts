/**
 * What this device knows about the room it is in.
 *
 * @module domains/party/session/types
 */
import type {
  PartyAsk,
  PartyPlaybackState,
  PartyQueueItem,
} from '@party/schemas'
import type {
  PartyMemberRole,
  PartyPermission,
  PartyPermissionOverrides,
  PartyRolePermissions,
} from '@party/types'

/** A person in the room, as the event stream describes them. */
export interface PartyMember {
  userId: string
  name: string
  avatar: string | null
  role: PartyMemberRole
  overrides: PartyPermissionOverrides
  joinedAt: string
}

/** The event stream: not opened, opening, open, or trying again. */
export type PartyConnection = 'off' | 'connecting' | 'live' | 'reconnecting'

/** Why the room is over for this person. */
export type PartyEnding = 'host' | 'empty' | 'idle' | 'removed' | 'left'

/** A passing line about something someone did. */
export interface PartyNotice {
  id: string
  actorId: string
  text: string
}

/** Someone asking for a thing they may not do. */
export interface PartyAskCard {
  id: string
  userId: string
  permission: PartyAsk
}

export interface PartySessionState {
  code: string | null
  userId: string | null
  name: string
  rolePermissions: PartyRolePermissions
  members: readonly PartyMember[]
  items: Readonly<Record<string, PartyQueueItem>>
  order: readonly string[]
  playback: PartyPlaybackState | null
  revision: number
  connection: PartyConnection
  /** This device is away from the room's position and coming back. */
  isCatchingUp: boolean
  /** The room plays but this device is stopped (blocked autoplay, headset). */
  isHeld: boolean
  notices: readonly PartyNotice[]
  asks: readonly PartyAskCard[]
  /** What the person just tried and may not do. */
  denied: PartyPermission | null
  /** The host left and this person took over. */
  isNewHost: boolean
  ending: PartyEnding | null
}
