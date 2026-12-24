/**
 * Fixes which version of the episode the room watches.
 *
 * @module domains/party/services/version/service
 * @remarks
 * Servers and dubs of one episode can be different cuts: the same second is
 * another scene. The host's is the reference and everybody else only gets the
 * ones that last the same. While the room waits to start only the host sets it;
 * if the room started without one, whoever says it first does. Later on only
 * the host replaces it, when nothing of that length plays any more.
 */
import type { PartyVersionBody } from '@party/schemas'
import {
  requireMemberRole,
  resolveActiveRoom,
} from '@party/services/room-access'
import { changePlayback } from '@party/services/room-playback'

export const partyVersionService = {
  /** `userId` plays `uid` in this version. */
  async setVersion(
    userId: string,
    code: string,
    { uid, key, seconds, isReplacing }: PartyVersionBody
  ): Promise<void> {
    const room = await resolveActiveRoom(code)
    const isHost = (await requireMemberRole(room.id, userId)) === 'host'
    await changePlayback(room, (playback) => {
      if (playback.uid !== uid) return
      const isAllowed = playback.version
        ? isHost && isReplacing === true
        : isHost || playback.status !== 'loading'
      return isAllowed ? { ...playback, version: { key, seconds } } : undefined
    })
  },
}
