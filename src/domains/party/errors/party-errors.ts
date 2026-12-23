/**
 * Errors raised by party rooms.
 *
 * @module domains/party/errors/party-errors
 * @remarks
 * - `PARTY_ROOM_NOT_FOUND` → 404.
 * - `PARTY_ROOM_CLOSED` → 409.
 * - `PARTY_ROOM_LIMIT_EXCEEDED` → 409.
 * - A wrong password or a missing role is an authorization failure, so it uses
 *   the shared `authForbidden` (403) rather than a domain code.
 */
import { DomainError, InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

/**
 * Builds the 503 error for a failed live-state (Dragonfly) operation.
 *
 * @param operation - Short name of the failing operation, e.g. `[SET_PLAYBACK_STATE]`
 * @param details - Structured context for logs
 * @param cause - The underlying Redis error
 */
export const partyLiveStateError = (
  operation: string,
  details: unknown,
  cause: unknown
) =>
  new InfraError(
    ErrorCodes.CACHE_ERROR,
    `Party live state failed ${operation}`,
    details,
    cause
  )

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

/** Builds the 404 error for a user who is not a member of the room. */
export const partyMemberNotFound = (code: string, userId: string) =>
  new DomainError(ErrorCodes.PARTY_MEMBER_NOT_FOUND, 'Party member not found', {
    code,
    userId,
  })

/** Builds the 404 error for a page a room can put nothing on from. */
export const partyNothingToPlay = (page: string) =>
  new DomainError(ErrorCodes.PARTY_NOTHING_TO_PLAY, 'Nothing to play there', {
    page,
  })

/**
 * Builds the 409 error for a command based on an outdated room revision.
 *
 * @remarks
 * `currentRevision` lets the client rebase and retry without another request.
 */
export const partyStaleRevision = (code: string, currentRevision: number) =>
  new DomainError(
    ErrorCodes.PARTY_STALE_REVISION,
    'Command is based on an outdated room revision',
    { code, currentRevision }
  )

/** Builds the 409 error for a command id whose first delivery is still running. */
export const partyCommandInProgress = (code: string, commandId: string) =>
  new DomainError(
    ErrorCodes.PARTY_COMMAND_IN_PROGRESS,
    'Command is already being processed',
    { code, commandId }
  )

/**
 * Builds the 409 error for a queue command that does not fit the room's queue
 * (unknown item, duplicate uid, queue full, index out of range).
 *
 * @remarks
 * The client should refresh from the event stream and decide again.
 */
export const partyQueueInvalid = (reason: string) =>
  new DomainError(
    ErrorCodes.PARTY_QUEUE_INVALID,
    'Command does not fit the room queue',
    { reason }
  )

/** Builds the 409 error for an ask that expired, was answered, or no longer fits. */
export const partyAskGone = (code: string, askId: string) =>
  new DomainError(ErrorCodes.PARTY_ASK_GONE, 'Ask is no longer waiting', {
    code,
    askId,
  })

/** Builds the retryable 409 error for a room whose command lock stayed taken. */
export const partyRoomBusy = (code: string) =>
  new DomainError(
    ErrorCodes.PARTY_COMMAND_IN_PROGRESS,
    'Room is busy, retry shortly',
    { code }
  )

/** Builds the 409 error for a user who already owns the most active rooms allowed. */
export const partyRoomLimitExceeded = (limit: number) =>
  new DomainError(
    ErrorCodes.PARTY_ROOM_LIMIT_EXCEEDED,
    `Room limit reached: at most ${limit} active rooms per user`,
    { limit }
  )
