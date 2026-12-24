/**
 * Changes a room's playback state on the server's own account.
 *
 * @module domains/party/services/room-playback/service
 * @remarks
 * Commands go through the command service; this is for what nobody asked for
 * with a button: starting once people loaded it, fixing the room's version.
 */
import { playbackStateStore } from '@party/cache/playback-state'
import { withRoomLock } from '@party/cache/room-lock'
import {
  roomRepository,
  roomRevisionRepository,
} from '@party/repositories/room'
import type { PartyPlaybackState } from '@party/schemas'
import { broadcast } from '@party/services/room-broadcast'

/**
 * Reads the state under the room's lock and stores and tells what `decide`
 * makes of it; nothing happens when it returns `undefined`.
 */
export const changePlayback = (
  { id, code }: { id: number; code: string },
  decide: (now: PartyPlaybackState) => PartyPlaybackState | undefined
): Promise<void> =>
  withRoomLock(code, async () => {
    const [room, playback] = await Promise.all([
      roomRepository.findPublicByCode(code),
      playbackStateStore.get(code),
    ])
    const data = room?.isActive && playback ? decide(playback) : undefined
    if (!room || !data) return
    const revision = await roomRevisionRepository.advance(id, room.revision)
    if (revision === undefined) return
    await playbackStateStore.set(code, data)
    await broadcast(code, { type: 'playback', revision, data })
  })
