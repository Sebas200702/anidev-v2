/**
 * Takes over the engine a crossfade or gapless hand-over already started.
 *
 * @module domains/player/services/coordinator/adopt
 */
import type { CoordinatorContext } from './context'
import type { Incoming } from './crossfade'
import { onEvent } from './events'
import { discardWarmed } from './lookahead'

/** Takes over the engine the crossfade already started. */
export const adopt = (
  ctx: CoordinatorContext,
  taken: Incoming,
  uid: string
) => {
  const item = ctx.store.getState().queue.items[uid]
  const outgoing = ctx.engine
  ctx.abort?.abort()
  // The adopted track owns a fresh controller: without one the lookahead
  // never warms or crossfades from it, so every other transition was a cut.
  ctx.abort = new AbortController()
  ctx.stopEngine()
  ctx.activeUid = uid
  ctx.activeNonce = ctx.store.getState().queue.restartNonce
  ctx.preloadedUid = undefined
  ctx.crossfadeUid = undefined
  ctx.gapless.reset()
  discardWarmed(ctx)
  ctx.hasStarted = false
  ctx.patch({ details: undefined })
  // A skip during a fade: the earlier outgoing engine goes now, never three at once.
  ctx.crossfader.dispose()
  if (outgoing)
    ctx.crossfader.retire(
      outgoing,
      taken.overlapSeconds ?? ctx.store.getState().prefs.crossfadeSeconds
    )
  ctx.registry.adopt(taken.engine.kind, taken.engine)
  ctx.engine = taken.engine
  ctx.stopEngine = ctx.engine.subscribe((event) => onEvent(ctx, event, item))
  ctx.syncPosition()
  ctx.setStatus('playing')
  ctx.markStarted(item)
}
