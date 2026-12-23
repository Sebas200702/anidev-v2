/**
 * What an authorized member's stream needs from the room.
 *
 * @module domains/party/services/room/stream-seat
 */
import { memberRepository } from '@party/repositories/member'
import { watchPresence } from '@party/services/presence'
import { buildInitialEvents } from './snapshot'

/** The snapshot is read lazily, so live events come first. */
export const streamSeat = (
  room: Parameters<typeof buildInitialEvents>[0],
  userId: string
) => ({
  getInitialEvents: () => buildInitialEvents(room),
  isMember: async () => !!(await memberRepository.findRole(room.id, userId)),
  /** Counts the open stream as being in the room. */
  watch: (close: () => void) =>
    watchPresence({ roomId: room.id, userId }, close),
})
