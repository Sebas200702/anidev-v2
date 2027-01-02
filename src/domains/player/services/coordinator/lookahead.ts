/**
 * Look-ahead work while an item plays: warming the next one and crossfading.
 *
 * @module domains/player/services/coordinator/lookahead
 */
import { isInRoom } from '@player/services/room-state'
import type { MediaItem } from '@player/types'
import { canAdvanceByItself } from './auto-advance'
import type { CoordinatorContext } from './context'
import type { Incoming, Warmable } from './crossfade'
import {
  canSpareLine,
  getCrossfadeSeconds,
  getNextUid,
  shouldCrossfade,
  shouldPreload,
} from './preload'
import { closeWarmSlot, openWarmSlot } from './warm-slot'

/** Warms the next item once the current one is close enough to its end. */
export const maybePreload = (ctx: CoordinatorContext, item: MediaItem) => {
  const { engine, store, registry } = ctx
  if (!engine) return
  const { queue, playback } = store.getState()
  if (playback.isSwitching) return
  const nextUid = getNextUid(queue)
  const upcoming = nextUid === undefined ? undefined : queue.items[nextUid]
  if (!upcoming || nextUid === ctx.preloadedUid) return
  const snapshot = engine.getSnapshot()
  const { position, duration } = snapshot
  const isEarly =
    item.kind === 'music' && upcoming.kind === 'music' && canSpareLine(snapshot)
  const seconds = getCrossfadeSeconds(
    store.getState().prefs.crossfadeSeconds,
    item,
    upcoming
  )
  if (!isEarly && !shouldPreload(position, duration, seconds)) return
  ctx.preloadedUid = nextUid
  registry
    .get(upcoming.kind)
    .then((target) => target.preload?.(upcoming))
    .catch(() => {})
}

/** Drops the engine warmed for a crossfade that will not happen. */
export const discardWarmed = (ctx: CoordinatorContext) => {
  closeWarmSlot(ctx.warmed)
  ctx.warmed = undefined
}

/**
 * Loads the incoming track ahead (zero gain, not playing) so that when the
 * fade starts it only has to play: loading at that moment would eat the fade.
 */
const warm = (ctx: CoordinatorContext, uid: string, upcoming: MediaItem) => {
  if (ctx.warmed?.uid === uid) return
  discardWarmed(ctx)
  ctx.warmed = openWarmSlot(ctx.crossfader, uid, upcoming)
}

/** Starts the overlap with the next music item when it is time. */
export const maybeCrossfade = (ctx: CoordinatorContext, item: MediaItem) => {
  const { engine, crossfader, store } = ctx
  // People in a room change item together, on the room's word.
  if (!engine || crossfader.isBusy || !ctx.abort || isInRoom()) return
  const { queue, prefs, playback } = store.getState()
  const nextUid = getNextUid(queue)
  const upcoming = nextUid === undefined ? undefined : queue.items[nextUid]
  if (
    !upcoming ||
    nextUid === ctx.crossfadeUid ||
    ctx.extras.blocksOverlap() ||
    playback.status !== 'playing' ||
    playback.isSwitching ||
    !item.transition.autoAdvance ||
    !canAdvanceByItself(item, prefs, queue)
  )
    return
  const seconds = getCrossfadeSeconds(prefs.crossfadeSeconds, item, upcoming)
  const { position, duration } = engine.getSnapshot()
  const mine = ctx.abort
  if (seconds > 0 && shouldPreload(position, duration, seconds))
    warm(ctx, nextUid as string, upcoming)
  else if (ctx.warmed) discardWarmed(ctx)
  if (!shouldCrossfade(position, duration, seconds)) return
  ctx.crossfadeUid = nextUid
  const slot = ctx.warmed?.uid === nextUid ? ctx.warmed : undefined
  ctx.warmed = undefined
  const incoming = slot
    ? slot.engine.then((prepared) =>
        prepared
          ? crossfader.start(prepared, nextUid as string, engine, seconds, true)
          : undefined
      )
    : crossfader.begin(upcoming, engine, seconds, mine.signal)
  void incoming.then((started) => handOver(ctx, item, mine, started))
}

/**
 * Makes the queue advance onto an engine that already plays (crossfade or
 * gapless); the coordinator adopts it when the cursor moves.
 */
export const handOver = (
  ctx: CoordinatorContext,
  item: MediaItem,
  mine: AbortController,
  started: Incoming | undefined
) => {
  if (!started) return
  if (ctx.abort !== mine || ctx.activeUid !== item.uid)
    return started.engine.destroy()
  ;(started.engine as Warmable).publish?.()
  ctx.incoming = started
  ctx.send({ type: 'next', reason: 'ended' })
  if (ctx.incoming) {
    ctx.incoming = undefined
    started.engine.destroy()
  }
}
