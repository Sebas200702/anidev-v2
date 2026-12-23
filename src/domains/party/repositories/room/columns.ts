/**
 * Column projections of `party_room`.
 *
 * @module domains/party/repositories/room/columns
 * @remarks
 * `passwordHash` and the internal serial `id` are deliberately absent: the
 * public room code is the only identifier clients ever see.
 */
import { partyRoom } from '@db/schemas/party-room'

/** Columns safe to return to any client. */
export const PUBLIC_PARTY_ROOM_COLUMNS = {
  code: partyRoom.code,
  ownerId: partyRoom.ownerId,
  name: partyRoom.name,
  accessType: partyRoom.accessType,
  isActive: partyRoom.isActive,
  revision: partyRoom.revision,
  rolePermissions: partyRoom.rolePermissions,
  chatMode: partyRoom.chatMode,
  createdAt: partyRoom.createdAt,
} as const
