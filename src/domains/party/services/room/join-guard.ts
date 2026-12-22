/**
 * Who may join: not someone the host removed, and only with the password.
 *
 * @module domains/party/services/room/join-guard
 * @remarks
 * A removed person is refused first. Members re-joining never reach the password (or the throttle). For everybody
 * else an exhausted per-user budget, or a locked room for a user who already failed,
 * answers `429` before the
 * password is verified; a wrong password is `403` and counts against both
 * budgets; the right one clears the user's counter.
 */
import { joinThrottle } from '@party/cache/join-throttle'
import { partyRoomPolicies } from '@party/policies/room'
import {
  memberAdminRepository,
  memberRepository,
} from '@party/repositories/member'
import { verifyRoomPassword } from '@party/utils/room-password'
import { authForbidden } from '@shared/errors/auth-errors'
import { RateLimitedError } from '@shared/errors/rate-limited-error'
import type { resolveActiveRoom } from '@party/services/room-access'

type ActiveRoom = Awaited<ReturnType<typeof resolveActiveRoom>>

export const assertCanJoin = async (
  room: ActiveRoom,
  userId: string,
  password?: string
) => {
  if (await memberAdminRepository.wasRemoved(room.id, userId)) {
    throw authForbidden({ reason: 'removed_from_room' })
  }
  if (!partyRoomPolicies.requiresPassword(room)) return
  if (await memberRepository.findRole(room.id, userId)) return

  const attempt = await joinThrottle.registerAttempt(room.code, userId)
  if (attempt.blocked) throw new RateLimitedError(attempt.retryAfter)
  // The room-wide cap only applies to users who already failed, so spraying
  // wrong guesses can never lock out someone's first, correct attempt.
  if (attempt.attempts > 1) {
    const locked = await joinThrottle.checkRoom(room.code)
    if (locked.blocked) throw new RateLimitedError(locked.retryAfter)
  }

  const isValid =
    !!password &&
    !!room.passwordHash &&
    (await verifyRoomPassword(password, room.passwordHash))
  if (!isValid) {
    await joinThrottle.recordRoomFailure(room.code)
    throw authForbidden({ reason: 'invalid_room_password' })
  }
  await joinThrottle.reset(room.code, userId)
}
