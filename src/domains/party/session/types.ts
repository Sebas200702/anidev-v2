/**
 * What this device knows about the room it is in.
 *
 * @module domains/party/session/types
 */
import type {
  PartyAskAbout,
  PartyChatMessage,
  PartyPlaybackState,
  PartyQueueItem,
} from '@party/schemas'
import type {
  PartyChatMode,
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
  /** The host's word on them writing in the chat; `null` follows the room. */
  canChat: boolean | null
  joinedAt: string
  /** Which of the avatar colours is theirs (see `tones.ts`). */
  tone?: number
}

/** The event stream: not opened, opening, open, or trying again. */
export type PartyConnection = 'off' | 'connecting' | 'live' | 'reconnecting'

/** Why the room is over for this person. */
export type PartyEnding = 'host' | 'empty' | 'idle' | 'removed' | 'left'

/** Something written in the chat, shown over the picture for a moment. */
export interface PartyNotice {
  id: string
  message: PartyChatMessage
}

/** Something that happened, told between the messages of the chat. */
export interface PartyMoment {
  id: string
  text: string
  /** Epoch milliseconds. */
  sentAt: number
}

/** Someone asking for a thing they may not do. */
export interface PartyAskCard {
  id: string
  userId: string
  permissions: readonly PartyPermission[]
  /** "skip ahead", as in "wants to skip ahead". */
  what: string
}

/** Something this person asked for and nobody answered yet. */
export interface PartyAsked {
  id: string
  type: PartyAskAbout['type']
  what: string
  permissions: readonly PartyPermission[]
}

export interface PartySessionState {
  code: string | null
  userId: string | null
  name: string
  rolePermissions: PartyRolePermissions
  chatMode: PartyChatMode
  messages: readonly PartyChatMessage[]
  /** Messages from others since the chat was last on screen. */
  unread: number
  /** The chat is on screen, so nothing in it counts as unread. */
  isChatOpen: boolean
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
  /** The page shows something else, so this device plays nothing. */
  isAway: boolean
  notices: readonly PartyNotice[]
  asks: readonly PartyAskCard[]
  asked: readonly PartyAsked[]
  /** What the person just tried and may not do. */
  denied: PartyPermission | null
  /** The first picture of the room is complete: its queue and what is on. */
  isReady: boolean
  /** The host left and this person took over. */
  isNewHost: boolean
  /** What people did, for the chat to tell between messages. */
  moments: readonly PartyMoment[]
  ending: PartyEnding | null
}

/** What a room answers about itself and the person asking. */
export interface RoomGlance {
  isActive: boolean
  viewer: { role: string | null; isRemoved: boolean }
}
