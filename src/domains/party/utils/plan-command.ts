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
import type {
  PartyCommand,
  PartyPlaybackState,
  PartyQueueCommand,
} from '@party/schemas'
import {
  applyPlaybackCommand,
  startItem,
  switchCurrent,
} from './apply-playback'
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

/**
 * What just came on waits at its first second until devices have loaded it (see
 * the ready service). A chapter has no clock: everybody reads on their own.
 */
const awaitLoading = (
  state: PartyPlaybackState,
  { items }: QueueState
): PartyPlaybackState =>
  state.status !== 'playing' || items[state.uid ?? '']?.kind === 'manga'
    ? state
    : { ...state, status: 'loading' }

/** Plans a command that edits or walks the queue. */
const planQueueCommand = (
  { queue, playback, nowMs }: PlanContext,
  command: PartyQueueCommand
): CommandPlan => {
  const before = playback?.uid ?? null
  // Two members can report the same ending; only the first one counts.
  if (command.type === 'next' && command.payload) {
    if (command.payload.endedUid !== before) {
      throw partyQueueInvalid('That item is not playing any more')
    }
  }
  const next = applyQueueCommand(queue, command, before)
  const [first] = command.type === 'enqueue' ? command.payload.items : []
  const isPutOn =
    command.type === 'enqueue' && command.payload.position === 'now'
  if (first && (before === null || isPutOn)) {
    return {
      queue: next.queue,
      playback: awaitLoading(startItem(playback, first.uid, nowMs), next.queue),
    }
  }
  const navigates = command.type === 'next' || command.type === 'previous'
  const moved = navigates || next.currentUid !== before
  return {
    queue: navigates ? undefined : next.queue,
    playback: moved
      ? awaitLoading(
          switchCurrent(playback, next.currentUid, nowMs),
          next.queue
        )
      : undefined,
  }
}

/** @throws DomainError `PARTY_QUEUE_INVALID` when the command does not fit the queue. */
export const planCommand = (
  context: PlanContext,
  command: PartyCommand
): CommandPlan => {
  const { queue, playback, nowMs } = context
  switch (command.type) {
    case 'setCurrent':
      if (
        command.payload.uid !== null &&
        !(command.payload.uid in queue.items)
      ) {
        throw partyQueueInvalid('Unknown queue item')
      }
      return {
        queue: undefined,
        playback: awaitLoading(
          applyPlaybackCommand(playback, command, nowMs),
          queue
        ),
      }
    case 'play':
    case 'pause':
    case 'seek':
    case 'rate':
      return {
        queue: undefined,
        playback: applyPlaybackCommand(playback, command, nowMs),
      }
    default:
      return planQueueCommand(context, command)
  }
}
