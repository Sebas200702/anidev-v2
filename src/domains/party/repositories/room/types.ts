/**
 * Types of the room repository.
 *
 * @module domains/party/repositories/room/types
 */
import type { partyRoom } from '@db/schemas/party-room'
import type {
  PartyAccessType,
  PartyChatMode,
  PartyRolePermissions,
} from '@party/types'

type PartyRoomRow = typeof partyRoom.$inferSelect

/** A room as any client may see it: no password hash, no internal id. */
export type PublicPartyRoom = Pick<
  PartyRoomRow,
  | 'code'
  | 'ownerId'
  | 'name'
  | 'accessType'
  | 'isActive'
  | 'revision'
  | 'rolePermissions'
  | 'chatMode'
  | 'createdAt'
>

/** A room with the fields the server needs to authorize a join. Never serialize it. */
export interface PartyRoomWithSecret extends PublicPartyRoom {
  id: number
  passwordHash: string | null
}

/** Input to create a room; the creator becomes its host. */
export interface CreatePartyRoomInput {
  ownerId: string
  name: string
  accessType: PartyAccessType
  /** Required when `accessType` is `password`, forbidden otherwise. */
  passwordHash?: string
  /** Defaults to the roles of a new room. */
  rolePermissions?: PartyRolePermissions
  /** Defaults to `everyone`. */
  chatMode?: PartyChatMode
}

/** How many are inside a room, and the first few of them. */
export interface RoomPeople {
  memberCount: number
  people: { name: string; avatar: string | null }[]
}
