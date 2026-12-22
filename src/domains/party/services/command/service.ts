/**
 * Command sequencer of a party room.
 *
 * @module domains/party/services/command/service
 * @remarks
 * The server is the single authority on command order:
 *
 * 1. the actor must hold the permissions the command needs; the ones that
 *    depend on the queue are checked again under the lock;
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
import { staticPermissions } from '@party/policies/command'
import type { PartyCommand } from '@party/schemas'
import {
  missingPermission,
  requirePermissions,
  resolveActiveRoom,
} from '@party/services/room/access'
import { applyCommand } from './apply'
import { stampItems } from './stamp'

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
    const permissions = await requirePermissions(room, actorId)
    const missing = staticPermissions(command).find(
      (permission) => permissions[permission] !== 'allow'
    )
    if (missing) throw missingPermission(missing, permissions)

    const dedupeId = `${actorId}:${command.id}`
    if (!(await commandDedupeStore.reserve(code, dedupeId))) {
      const earlier = await commandDedupeStore.find(code, dedupeId)
      if (typeof earlier === 'object') {
        return { revision: earlier.revision, isDuplicate: true }
      }
      throw partyCommandInProgress(code, command.id)
    }

    try {
      const stamped = await stampItems(command, room.id, actorId)
      const revision = await withRoomLock(code, () =>
        applyCommand({ roomId: room.id, code, actorId, permissions }, stamped)
      )
      await commandDedupeStore.complete(code, dedupeId, { revision })
      return { revision, isDuplicate: false }
    } catch (error) {
      await commandDedupeStore.release(code, dedupeId).catch(() => undefined)
      throw error
    }
  },
}
