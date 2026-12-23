/**
 * Types of the room service.
 *
 * @module domains/party/services/room/types
 */
import type {
  PartyAccessType,
  PartyChatMode,
  PartyRolePermissionsChange,
} from '@party/types'

export interface CreateRoomInput {
  name: string
  accessType: PartyAccessType
  password?: string
  /** Roles left out start as in any new room. */
  rolePermissions?: PartyRolePermissionsChange
  /** `everyone` when left out. */
  chatMode?: PartyChatMode
}

/** What the host changes for everybody; what is left out stays. */
export interface RoomRulesChange {
  rolePermissions?: PartyRolePermissionsChange
  chatMode?: PartyChatMode
}
