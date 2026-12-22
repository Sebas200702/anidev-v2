/**
 * Types of the room service.
 *
 * @module domains/party/services/room/types
 */
import type {
  PartyAccessType,
  PartyChatMode,
  PartyRolePermissions,
} from '@party/types'

export interface CreateRoomInput {
  name: string
  accessType: PartyAccessType
  password?: string
  /** Roles left out start as in any new room. */
  rolePermissions?: Partial<PartyRolePermissions>
  /** `everyone` when left out. */
  chatMode?: PartyChatMode
}

/** What the host changes for everybody; what is left out stays. */
export interface RoomRulesChange {
  rolePermissions?: Partial<PartyRolePermissions>
  chatMode?: PartyChatMode
}
