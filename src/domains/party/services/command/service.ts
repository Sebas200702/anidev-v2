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
 * 3. under the room lock the command is checked against `baseRevision`, planned
 *    against the live queue and playback state, and the revision is advanced by
 *    compare-and-set (see {@link applyCommand});
 * 4. the sequenced command is broadcast to every member.
 *
 * If a step after the reservation fails, the id is released so the client can
 * retry. A failure after the revision advanced leaves that revision consumed
 * without a broadcast; clients heal on the next snapshot (reconnect).
 */
import { commandDedupeStore } from '@party/cache/command-dedupe'
import { withRoomLock } from '@party/cache/room-lock'
import { partyCommandInProgress } from '@party/errors'
import { type PartyCommand, requiredAction } from '@party/schemas'
import { requireAction, resolveActiveRoom } from '@party/services/room/access'
import { applyCommand } from './apply'

export interface CommandResult {
  revision: number
  /** `true` when this id was already applied and nothing ran again. */
  isDuplicate: boolean
}

export const partyCommandService = {
  async submit(
    actorId: string,
    code: string,
    command: PartyCommand
  ): Promise<CommandResult> {
    const room = await resolveActiveRoom(code)
    await requireAction(room.id, actorId, requiredAction(command))

    const dedupeId = `${actorId}:${command.id}`
    if (!(await commandDedupeStore.reserve(code, dedupeId))) {
      const earlier = await commandDedupeStore.find(code, dedupeId)
      if (typeof earlier === 'object') {
        return { revision: earlier.revision, isDuplicate: true }
      }
      throw partyCommandInProgress(code, command.id)
    }

    try {
      const revision = await withRoomLock(code, () =>
        applyCommand(room.id, code, actorId, command)
      )
      await commandDedupeStore.complete(code, dedupeId, { revision })
      return { revision, isDuplicate: false }
    } catch (error) {
      await commandDedupeStore.release(code, dedupeId).catch(() => undefined)
      throw error
    }
  },
}
