/**
 * Types of the room service.
 *
 * @module domains/party/services/room/types
 */
import type { PartyAccessType, PartyRolePermissions } from '@party/types'

export interface CreateRoomInput {
  name: string
  accessType: PartyAccessType
  password?: string
  /** Roles left out start as in any new room. */
  rolePermissions?: Partial<PartyRolePermissions>
}
