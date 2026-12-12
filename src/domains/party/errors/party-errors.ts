/**
 * Errors raised by party rooms.
 *
 * @module domains/party/errors/party-errors
 * @remarks
 * - `PARTY_ROOM_NOT_FOUND` → 404.
 * - `PARTY_ROOM_CLOSED` → 409.
 * - A wrong password or a missing role is an authorization failure, so it uses
 *   the shared `authForbidden` (403) rather than a domain code.
 */
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

/** Builds the 404 error for an unknown room code. */
export const partyRoomNotFound = (code: string) =>
  new DomainError(ErrorCodes.PARTY_ROOM_NOT_FOUND, 'Party room not found', {
    code,
  })

/** Builds the 409 error for a room that was already closed. */
export const partyRoomClosed = (code: string) =>
  new DomainError(ErrorCodes.PARTY_ROOM_CLOSED, 'Party room is closed', {
    code,
  })
