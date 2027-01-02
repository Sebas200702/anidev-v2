/**
 * Engine event handling: progress, end of item, errors and external toggles.
 *
 * @module domains/player/services/coordinator/events
 */
import { offerOrder } from '@player/services/order-prompt'
import { getCurrentUid } from '@player/services/queue'
import { runQueueEnd } from '@player/services/queue-end'
import { roomSessionStore } from '@player/services/room-state'
import type { EngineEvent, MediaItem } from '@player/types'
import { canAdvanceByItself } from './auto-advance'
import type { CoordinatorContext } from './context'
import { pickDetails } from './details'
import { maybeCrossfade, maybePreload } from './lookahead'

/**
 * Marks the item failed and stays on it: a failure never advances the queue,
 * so the page does not navigate and the viewer decides to retry or move on.
 */
export const fail = (ctx: CoordinatorContext) => ctx.setStatus('error')

const handleEnded = (ctx: CoordinatorContext, item: MediaItem) => {
  ctx.syncPosition()
  const { room } = roomSessionStore.getState()
  if (room) {
    // The room decides what follows, for everyone at once.
    ctx.setStatus('ended')
    return room.onItemEnded(item.uid)
  }
  if (ctx.extras.onEnded()) return
  const { prefs, queue: before } = ctx.store.getState()
  if (!canAdvanceByItself(item, prefs, before)) {
    ctx.setStatus('ended')
    return offerOrder(ctx, item)
  }
  ctx.send({ type: 'next', reason: 'ended' })
  const after = ctx.store.getState().queue
  if (
    getCurrentUid(after) === getCurrentUid(before) &&
    after.restartNonce === before.restartNonce
  ) {
    ctx.setStatus('ended')
    // The queue is over: what happens next is the viewer's choice.
    void runQueueEnd(ctx.store.getState().prefs.queue.onEnd, item, {
      send: ctx.send,
    })
  }
}

const handleStatus = (ctx: CoordinatorContext, item: MediaItem) => {
  if (ctx.isSettling || !ctx.engine) return
  const { status } = ctx.engine.getSnapshot()
  if (status !== 'playing' && status !== 'paused') return
  ctx.setStatus(status)
  if (status === 'playing') ctx.markStarted(item)
}

/** Reacts to one event of the active engine. */
export const onEvent = (
  ctx: CoordinatorContext,
  event: EngineEvent,
  item: MediaItem
) => {
  if (event.type === 'timeupdate') {
    ctx.syncPosition()
    maybePreload(ctx, item)
    maybeCrossfade(ctx, item)
    ctx.gapless.onTimeUpdate(item)
  } else if (event.type === 'infochange' && ctx.engine)
    ctx.patch({ details: pickDetails(ctx.engine.getSnapshot()) })
  else if (event.type === 'switching') {
    ctx.patch({ isSwitching: event.isSwitching })
    // The next song was got ready in the mode that was left.
    if (item.kind === 'music') ctx.preloadedUid = undefined
  } else if (event.type === 'ended') handleEnded(ctx, item)
  else if (event.type === 'error' && event.fatal) fail(ctx)
  else if (event.type === 'statuschange') handleStatus(ctx, item)
}
