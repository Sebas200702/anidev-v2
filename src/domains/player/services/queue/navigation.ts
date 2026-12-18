/**
 * Queue navigation handlers: next, previous and jumpTo.
 *
 * @module domains/player/services/queue/navigation
 * @remarks
 * The history is separate from the order, so "previous" behaves the same in
 * linear and shuffled queues. Restarting the current item is signalled by
 * incrementing `restartNonce`, which keeps the reducer free of side effects.
 */
import { PREVIOUS_RESTART_SECONDS } from '@player/constants'
import type { QueueState } from '@player/types'
import { archiveCurrent, getCurrentUid, insertAt } from './helpers'

const restart = (state: QueueState): QueueState => ({
  ...state,
  restartNonce: state.restartNonce + 1,
})

/** Makes `uid` current, archiving the item that was playing. */
export const jumpTo = (state: QueueState, uid: string): QueueState => {
  const index = state.playOrder.indexOf(uid)
  if (index < 0 || index === state.cursor) return state
  return { ...archiveCurrent(state), cursor: index }
}

/**
 * Advances to the next item.
 *
 * @param reason - `ended` (natural end) replays the item under `repeat: one`;
 * `user` skips it. At the end of the queue it wraps under `repeat: all` (or
 * when `wrap` asks for it once) and otherwise changes nothing.
 */
export const next = (
  state: QueueState,
  reason: 'user' | 'ended',
  wrap = false
): QueueState => {
  if (getCurrentUid(state) === undefined) return state
  if (reason === 'ended' && state.repeat === 'one') return restart(state)
  const isLast = state.cursor + 1 >= state.playOrder.length
  if (isLast && state.repeat !== 'all' && !wrap) return state
  const target = isLast ? 0 : state.cursor + 1
  if (target === state.cursor) return restart(state)
  return { ...archiveCurrent(state), cursor: target }
}

/**
 * Goes back: restarts the item past {@link PREVIOUS_RESTART_SECONDS} (or when
 * nothing was played before), otherwise pops the history.
 */
export const previous = (
  state: QueueState,
  positionSeconds: number
): QueueState => {
  const current = getCurrentUid(state)
  if (current === undefined) return state
  const uid = state.history.at(-1)
  if (positionSeconds > PREVIOUS_RESTART_SECONDS || uid === undefined) {
    return restart(state)
  }
  const history = state.history.slice(0, -1)
  const index = state.playOrder.indexOf(uid)
  if (index >= 0) return { ...state, history, cursor: index }
  return {
    ...state,
    history,
    order: insertAt(state.order, state.order.indexOf(current), uid),
    playOrder: insertAt(state.playOrder, state.cursor, uid),
  }
}
