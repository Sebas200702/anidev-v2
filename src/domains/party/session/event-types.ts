/**
 * Payloads of the room's event stream, as this client reads them.
 *
 * @module domains/party/session/event-types
 * @remarks
 * The stream comes from our own server over an authenticated connection, so
 * the shapes are trusted here instead of shipping the validator to browsers.
 */
import type {
  PartyAsk,
  PartyChatMessage,
  PartyPlaybackState,
  PartyQueueItem,
} from '@party/schemas'
import type {
  PartyChatMode,
  PartyPermissionOverrides,
  PartyRolePermissions,
} from '@party/types'
import type { PartyMember } from './types'

export type MembersData =
  | { action: 'snapshot'; members: PartyMember[] }
  | { action: 'joined'; member: PartyMember }
  | {
      action: 'left'
      userId: string
      newHostId?: string
      isRemoved?: boolean
      /** Nobody heard of them for a while. */
      isLost?: boolean
    }
  | { action: 'role'; userId: string; role: 'dj' | 'listener' }
  | {
      action: 'permissions'
      userId: string
      overrides: PartyPermissionOverrides
    }
  | { action: 'chat'; userId: string; canChat: boolean }
  | { action: 'host'; userId: string; previousHostId: string }

export type ChatData =
  | { action: 'snapshot'; messages: PartyChatMessage[] }
  | { action: 'message'; message: PartyChatMessage }

export type AskData =
  | { action: 'new'; ask: PartyAsk }
  | {
      action: 'answered'
      id: string
      answeredBy: string
      outcome: 'accepted' | 'declined' | 'late'
    }

export interface CommandData {
  id: string
  actorId: string
  type: string
  payload?: {
    items?: PartyQueueItem[]
    position?: 'end' | 'next' | 'now'
    uid?: string
    endedUid?: string
  }
  playback?: PartyPlaybackState
  queue?: { order: string[] }
}

/** One event of the stream. */
export type RoomEvent =
  | {
      type: 'room'
      data: {
        name?: string
        rolePermissions: PartyRolePermissions
        chatMode: PartyChatMode
      }
    }
  | { type: 'chat'; data: ChatData }
  | { type: 'members'; data: MembersData }
  | { type: 'queue'; revision: number; data: { items: PartyQueueItem[] } }
  | { type: 'playback'; revision: number; data: PartyPlaybackState }
  | { type: 'command'; revision: number; data: CommandData }
  | { type: 'ask'; data: AskData }
  | { type: 'closed'; data: { reason: 'host' | 'empty' | 'idle' } }
