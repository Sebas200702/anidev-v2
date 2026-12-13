/**
 * Decides what a command changes: the queue, the playback state, or both.
 *
 * @module domains/party/utils/plan-command
 * @remarks
 * Pure and side-effect free, so it can run before the revision advances: an
 * invalid command throws here and the room revision is never consumed. A field
 * left `undefined` in the result means "unchanged, do not write".
 */
import { partyQueueInvalid } from '@party/errors'
import type { PartyCommand, PartyPlaybackState } from '@party/schemas'
import { applyPlaybackCommand, switchCurrent } from './apply-playback'
import { type QueueState, applyQueueCommand } from './apply-queue'

export interface PlanContext {
  queue: QueueState
  playback: PartyPlaybackState | undefined
  nowMs: number
}

export interface CommandPlan {
  queue: QueueState | undefined
  playback: PartyPlaybackState | undefined
}

/** @throws DomainError `PARTY_QUEUE_INVALID` when the command does not fit the queue. */
export const planCommand = (
  { queue, playback, nowMs }: PlanContext,
  command: PartyCommand
): CommandPlan => {
  switch (command.type) {
    case 'play':
    case 'pause':
    case 'seek':
    case 'rate':
      return {
        queue: undefined,
        playback: applyPlaybackCommand(playback, command, nowMs),
      }
    case 'setCurrent': {
      const { uid } = command.payload
      if (uid !== null && !(uid in queue.items)) {
        throw partyQueueInvalid('Unknown queue item')
      }
      return {
        queue: undefined,
        playback: applyPlaybackCommand(playback, command, nowMs),
      }
    }
    default: {
      const before = playback?.uid ?? null
      const next = applyQueueCommand(queue, command, before)
      const navigates = command.type === 'next' || command.type === 'previous'
      const moved = navigates || next.currentUid !== before
      return {
        queue: navigates ? undefined : next.queue,
        playback: moved
          ? switchCurrent(playback, next.currentUid, nowMs)
          : undefined,
      }
    }
  }
}
