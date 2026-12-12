/**
 * Command sequencer of a party room.
 *
 * @module domains/party/services/command/service
 * @remarks
 * The server is the single authority on command order:
 *
 * 1. the actor must hold the permission the command needs;
 * 2. the command id is reserved per actor, so a retry gets the original
 *    revision back instead of being applied twice;
 * 3. the room revision is advanced by compare-and-set against `baseRevision`; a
 *    stale base is rejected with the current revision so the client can rebase;
 * 4. playback state is recomputed on the server clock and stored;
 * 5. the sequenced command is broadcast to every member.
 *
 * If a step after the reservation fails, the id is released so the client can
 * retry. A failure after the revision advanced leaves that revision consumed
 * without a broadcast; clients heal on the next snapshot (reconnect).
 */
import { commandDedupeStore } from '@party/cache/command-dedupe'
import { playbackStateStore } from '@party/cache/playback-state'
import {
  partyCommandInProgress,
  partyRoomClosed,
  partyStaleRevision,
} from '@party/errors'
import {
  roomRepository,
  roomRevisionRepository,
} from '@party/repositories/room'
import { type PartyCommand, isPlaybackCommand } from '@party/schemas'
import { applyPlaybackCommand } from '@party/utils/apply-playback'
import { requireAction, resolveActiveRoom } from '../room/access'
import { broadcast } from '../room/broadcast'

export interface CommandResult {
  revision: number
  /** `true` when this id was already applied and nothing ran again. */
  isDuplicate: boolean
}

/** Why a compare-and-set failed: the room closed, or the base was stale. */
const rejectAdvance = async (code: string) => {
  const room = await roomRepository.findPublicByCode(code)
  if (!room?.isActive) return partyRoomClosed(code)
  return partyStaleRevision(code, room.revision)
}

export const partyCommandService = {
  async submit(
    actorId: string,
    code: string,
    command: PartyCommand
  ): Promise<CommandResult> {
    const room = await resolveActiveRoom(code)
    await requireAction(
      room.id,
      actorId,
      isPlaybackCommand(command) ? 'controlPlayback' : 'editQueue'
    )

    const dedupeId = `${actorId}:${command.id}`
    if (!(await commandDedupeStore.reserve(code, dedupeId))) {
      const earlier = await commandDedupeStore.find(code, dedupeId)
      if (typeof earlier === 'object') {
        return { revision: earlier.revision, isDuplicate: true }
      }
      throw partyCommandInProgress(code, command.id)
    }

    try {
      const revision = await roomRevisionRepository.advance(
        room.id,
        command.baseRevision
      )
      if (revision === undefined) throw await rejectAdvance(code)

      const playback = isPlaybackCommand(command)
        ? applyPlaybackCommand(
            await playbackStateStore.get(code),
            command,
            Date.now()
          )
        : undefined
      if (playback) await playbackStateStore.set(code, playback)

      await broadcast(code, {
        type: 'command',
        revision,
        data: {
          id: command.id,
          actorId,
          type: command.type,
          payload: 'payload' in command ? command.payload : undefined,
          ...(playback && { playback }),
        },
      })
      await commandDedupeStore.complete(code, dedupeId, { revision })
      return { revision, isDuplicate: false }
    } catch (error) {
      await commandDedupeStore.release(code, dedupeId).catch(() => undefined)
      throw error
    }
  },
}
