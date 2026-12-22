/**
 * Runs an accepted ask.
 *
 * @module domains/party/services/ask/run
 * @remarks
 * The command goes on top of whatever the room is at now, with the asker as its
 * author and the permissions of whoever said yes. "Skip" was about what played
 * back then: if the room moved on, it no longer applies.
 */
import { playbackStateStore } from '@party/cache/playback-state'
import { withRoomLock } from '@party/cache/room-lock'
import { partyAskGone, partyRoomNotFound } from '@party/errors'
import { roomRepository } from '@party/repositories/room'
import type { PartyCommand, StoredAsk } from '@party/schemas'
import { applyCommand } from '@party/services/command'
import type { PartyPermissionLevels } from '@party/types'

const TIED_TO_ITEM: readonly PartyCommand['type'][] = [
  'next',
  'previous',
  'seek',
]

export const runAsk = (
  room: { id: number; code: string },
  { id, userId, command, uid }: StoredAsk,
  permissions: PartyPermissionLevels
): Promise<number> =>
  withRoomLock(room.code, async () => {
    const [now, playback] = await Promise.all([
      roomRepository.findPublicByCode(room.code),
      playbackStateStore.get(room.code),
    ])
    if (!now) throw partyRoomNotFound(room.code)
    if (TIED_TO_ITEM.includes(command.type) && (playback?.uid ?? null) !== uid)
      throw partyAskGone(room.code, id)
    return applyCommand(
      { roomId: room.id, code: room.code, actorId: userId, permissions },
      { ...command, baseRevision: now.revision }
    )
  })
