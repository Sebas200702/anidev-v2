/**
 * Pure queue reducer: applies a {@link PlayerCommand} to a {@link QueueState}.
 *
 * @module domains/player/services/queue/service
 * @remarks
 * Deterministic and side-effect free, so a party server can run the exact same
 * code. The revision increments once per command that changed something.
 */
import type { PlayerCommand, QueueState } from '@player/types'
import {
  clear,
  enqueue,
  enqueueMany,
  move,
  playNext,
  playNow,
  remove,
} from './editing'
import { jumpTo, next, previous } from './navigation'
import { restoreHistory, setRepeat, setShuffle } from './modes'

const reduce = (state: QueueState, command: PlayerCommand): QueueState => {
  switch (command.type) {
    case 'enqueue':
      return enqueue(state, command.item, command.allowRepeats)
    case 'enqueueMany':
      return enqueueMany(state, command.items, command.allowRepeats)
    case 'playNext':
      return playNext(state, command.item, command.allowRepeats)
    case 'playNow':
      return playNow(state, command.item)
    case 'remove':
      return remove(state, command.uid)
    case 'move':
      return move(state, command.uid, command.toIndex)
    case 'clear':
      return clear(state)
    case 'next':
      return next(state, command.reason, command.wrap)
    case 'previous':
      return previous(state, command.positionSeconds)
    case 'jumpTo':
      return jumpTo(state, command.uid)
    case 'setShuffle':
      return setShuffle(state, command.enabled, command.seed)
    case 'setRepeat':
      return setRepeat(state, command.mode)
    case 'restoreHistory':
      return restoreHistory(state, command.entries)
  }
}

/**
 * Applies `command` and returns the new state; the same object when the
 * command is a no-op (nothing changes, revision included).
 *
 * @example
 * const state = applyCommand(createQueueState(), enqueueCommand)
 */
export const applyCommand = (
  state: QueueState,
  command: PlayerCommand
): QueueState => {
  const result = reduce(state, command)
  if (result === state) return state
  return { ...result, revision: state.revision + 1 }
}
