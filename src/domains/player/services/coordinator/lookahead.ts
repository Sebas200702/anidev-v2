/**
 * Look-ahead work while an item plays: warming the next one and crossfading.
 *
 * @module domains/player/services/coordinator/lookahead
 */
import type { MediaItem } from '@player/types'
import type { CoordinatorContext } from './context'
import type { Incoming } from './crossfade'
import {
  getCrossfadeSeconds,
  getNextUid,
  shouldCrossfade,
  shouldPreload,
} from './preload'

/** Warms the next item once the current one is close enough to its end. */
export const maybePreload = (ctx: CoordinatorContext, item: MediaItem) => {
  const { engine, store, registry } = ctx
  if (!engine) return
  const { queue } = store.getState()
  const nextUid = getNextUid(queue)
  const upcoming = nextUid === undefined ? undefined : queue.items[nextUid]
  if (!upcoming || nextUid === ctx.preloadedUid) return
  const { position, duration } = engine.getSnapshot()
  const seconds = getCrossfadeSeconds(
    store.getState().prefs.crossfadeSeconds,
    item,
    upcoming
  )
  if (!shouldPreload(position, duration, seconds)) return
  ctx.preloadedUid = nextUid
  registry
    .get(upcoming.kind)
    .then((target) => target.preload?.(upcoming))
    .catch(() => {})
}

/** Starts the overlap with the next music item when it is time. */
export const maybeCrossfade = (ctx: CoordinatorContext, item: MediaItem) => {
  const { engine, crossfader, store } = ctx
  if (!engine || crossfader.isBusy || !ctx.abort) return
  const { queue, prefs, playback } = store.getState()
  const nextUid = getNextUid(queue)
  const upcoming = nextUid === undefined ? undefined : queue.items[nextUid]
  if (
    !upcoming ||
    nextUid === ctx.crossfadeUid ||
    ctx.extras.blocksOverlap() ||
    playback.status !== 'playing'
  )
    return
  const seconds = getCrossfadeSeconds(prefs.crossfadeSeconds, item, upcoming)
  const { position, duration } = engine.getSnapshot()
  if (!shouldCrossfade(position, duration, seconds)) return
  ctx.crossfadeUid = nextUid
  const mine = ctx.abort
  void crossfader
    .begin(upcoming, engine, seconds, mine.signal)
    .then((started) => handOver(ctx, item, mine, started))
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
  ctx.incoming = started
  ctx.send({ type: 'next', reason: 'ended' })
  if (ctx.incoming) {
    ctx.incoming = undefined
    started.engine.destroy()
  }
}
