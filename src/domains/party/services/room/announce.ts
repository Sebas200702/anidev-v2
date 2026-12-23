/**
 * Tells a room who just came in.
 *
 * @module domains/party/services/room/announce
 */
import { memberRepository } from '@party/repositories/member'
import { broadcast } from '@party/services/room-broadcast'

export const announceJoined = async (
  room: { id: number; code: string },
  userId: string
): Promise<void> => {
  const member = await memberRepository.findView(room.id, userId)
  await broadcast(room.code, {
    type: 'members',
    data: { action: 'joined', member },
  })
}
