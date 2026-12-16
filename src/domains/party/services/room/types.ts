/**
 * Types of the room service.
 *
 * @module domains/party/services/room/types
 */
import type { PartyAccessType } from '@party/types'

export interface CreateRoomInput {
  name: string
  accessType: PartyAccessType
  password?: string
}
