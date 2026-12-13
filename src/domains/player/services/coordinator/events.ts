/**
 * Engine event handling: progress, end of item, errors and external toggles.
 *
 * @module domains/player/services/coordinator/events
 */
import { getCurrentUid } from '@player/services/queue'
import type { EngineEvent, MediaItem } from '@player/types'
import type { CoordinatorContext } from './context'
import { MAX_AUTO_SKIPS } from './constants'
import { pickDetails } from './details'
import { maybeCrossfade, maybePreload } from './lookahead'

/**
 * Marks the item failed and skips it, unless the viewer was not playing it
 * (a page-entry load stays put, so nothing navigates on its own), the skips
 * hit {@link MAX_AUTO_SKIPS} or every item failed in a row.
 */
export const fail = (ctx: CoordinatorContext) => {
  const wasPaused = ctx.store.getState().playback.status === 'paused'
  ctx.errorStreak += 1
  ctx.setStatus('error')
  const { queue } = ctx.store.getState()
  if (wasPaused) return
  const limit = Math.min(Math.max(queue.playOrder.length, 1), MAX_AUTO_SKIPS)
  if (ctx.errorStreak >= limit) return
  ctx.send({ type: 'next', reason: 'user' })
}

const handleEnded = (ctx: CoordinatorContext, item: MediaItem) => {
  ctx.syncPosition()
  if (ctx.extras.onEnded()) return
  if (!item.transition.autoAdvance) return ctx.setStatus('ended')
  const before = ctx.store.getState().queue
  ctx.send({ type: 'next', reason: 'ended' })
  const after = ctx.store.getState().queue
  if (
    getCurrentUid(after) === getCurrentUid(before) &&
    after.restartNonce === before.restartNonce
  )
    ctx.setStatus('ended')
}

/** Reacts to one event of the active engine. */
export const onEvent = (
  ctx: CoordinatorContext,
  event: EngineEvent,
  item: MediaItem
) => {
  if (event.type === 'timeupdate') {
    ctx.errorStreak = 0
    ctx.syncPosition()
    maybePreload(ctx, item)
    maybeCrossfade(ctx, item)
    ctx.gapless.onTimeUpdate(item)
    ctx.extras.onTimeUpdate()
  } else if (event.type === 'infochange' && ctx.engine)
    ctx.patch({ details: pickDetails(ctx.engine.getSnapshot()) })
  else if (event.type === 'switching')
    ctx.patch({ isSwitching: event.isSwitching })
  else if (event.type === 'ended') handleEnded(ctx, item)
  else if (event.type === 'error' && event.fatal) fail(ctx)
  else if (event.type === 'statuschange' && !ctx.isSettling && ctx.engine) {
    const { status } = ctx.engine.getSnapshot()
    if (status === 'playing' || status === 'paused') {
      ctx.setStatus(status)
      if (status === 'playing') ctx.markStarted(item)
    }
  }
}
