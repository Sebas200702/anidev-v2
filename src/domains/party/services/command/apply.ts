/**
 * The locked part of a command: read state, plan, advance the revision, write.
 *
 * @module domains/party/services/command/apply
 * @remarks
 * Runs under the room lock (see `withRoomLock`), so the state read here is the
 * state of the revision being replaced. Order matters:
 *
 * 1. the base revision is checked first, so a stale command is reported as
 *    stale even if it would also be invalid against the newer queue;
 * 2. the actor's permissions are checked against the live queue, and the
 *    command is planned (pure) before the revision advances, so an invalid
 *    command never consumes a revision;
 * 3. state is written only after the revision advanced, and broadcast last.
 */
import { playbackStateStore } from '@party/cache/playback-state'
import { queueStateStore } from '@party/cache/queue-state'
import { partyRoomClosed, partyStaleRevision } from '@party/errors'
import {
  roomRepository,
  roomRevisionRepository,
} from '@party/repositories/room'
import { checkCommand } from '@party/policies/command'
import type { PartyCommand, PartyEvent } from '@party/schemas'
import { missingPermission } from '@party/services/room/access'
import type { PartyPermission } from '@party/types'
import { planCommand } from '@party/utils/plan-command'
import { broadcast } from '@party/services/room/broadcast'

/** Why a command cannot be applied: the room closed, or the base is stale. */
const rejectionFor = async (code: string) => {
  const room = await roomRepository.findPublicByCode(code)
  if (!room?.isActive) return partyRoomClosed(code)
  return partyStaleRevision(code, room.revision)
}

const buildEvent = (
  revision: number,
  actorId: string,
  command: PartyCommand,
  plan: ReturnType<typeof planCommand>
): PartyEvent => ({
  type: 'command',
  revision,
  data: {
    id: command.id,
    actorId,
    type: command.type,
    ...('payload' in command && { payload: command.payload }),
    ...(plan.playback && { playback: plan.playback }),
    ...(plan.queue && { queue: { order: plan.queue.order } }),
  },
})

/** Who sends the command, to which room, and what they may do there. */
export interface CommandActor {
  roomId: number
  code: string
  actorId: string
  permissions: readonly PartyPermission[]
}

/** Marks queued items with who added them; a client can never claim it. */
const stampItems = (command: PartyCommand, actorId: string): PartyCommand =>
  command.type === 'enqueue'
    ? {
        ...command,
        payload: {
          ...command.payload,
          items: command.payload.items.map((item) => ({
            ...item,
            addedBy: actorId,
          })),
        },
      }
    : command

/** Applies the command to the room and returns the new revision. */
export const applyCommand = async (
  { roomId, code, actorId, permissions }: CommandActor,
  received: PartyCommand
): Promise<number> => {
  const command = stampItems(received, actorId)
  const { baseRevision } = command
  const room = await roomRepository.findPublicByCode(code)
  if (!room?.isActive || room.revision !== baseRevision) {
    throw await rejectionFor(code)
  }

  const [queue, playback] = await Promise.all([
    queueStateStore.get(code),
    playbackStateStore.get(code),
  ])
  const live = { queue, playback, nowMs: Date.now() }
  const missing = checkCommand(command, { ...live, actorId, permissions })
  if (missing) throw missingPermission(missing)
  const plan = planCommand(live, command)

  const revision = await roomRevisionRepository.advance(roomId, baseRevision)
  if (revision === undefined) throw await rejectionFor(code)

  if (plan.queue) await queueStateStore.set(code, plan.queue)
  if (plan.playback) await playbackStateStore.set(code, plan.playback)
  await broadcast(code, buildEvent(revision, actorId, command, plan))
  return revision
}
