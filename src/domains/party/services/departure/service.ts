/**
 * Someone goes, by themselves or because nobody heard of them any more.
 *
 * @module domains/party/services/departure/service
 */
import { memberRepository } from '@party/repositories/member'
import { broadcast } from '@party/services/room-broadcast'
import { clearLiveState } from './live-state'

/**
 * Frees the seat, hands the room over if needed and tells everybody; the last
 * one out closes it.
 *
 * @param isOnlyIfStale - Leaves whoever showed up in the meantime in place
 * @returns Whether they were still there
 */
export const departMember = async (
  room: { id: number; code: string },
  userId: string,
  isOnlyIfStale = false
): Promise<boolean> => {
  const { code } = room
  const result = await memberRepository.leave(room.id, userId, isOnlyIfStale)
  if (!result.wasMember) return false

  await broadcast(code, {
    type: 'members',
    data: {
      action: 'left',
      userId,
      newHostId: result.newHostId,
      ...(isOnlyIfStale && { isLost: true }),
    },
  })
  if (result.isClosed) {
    await clearLiveState(code)
    await broadcast(code, { type: 'closed', data: { reason: 'empty' } })
  }
  return true
}
