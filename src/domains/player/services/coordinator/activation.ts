/**
 * Item activation: load an engine for the current item, or adopt the one a
 * crossfade already started.
 *
 * @module domains/player/services/coordinator/activation
 */
import { isInRoom } from '@player/services/room-session/store'
import { getPositionAt } from '@player/utils/playback-position'
import type { CoordinatorContext } from './context'
import type { Incoming } from './crossfade'
import { fail, onEvent } from './events'
import { discardWarmed } from './lookahead'

/** Smallest explicit start, so an engine never applies its own resume. */
const ROOM_MIN_START = 0.01

const isAbort = (error: unknown) =>
  error instanceof DOMException && error.name === 'AbortError'

/**
 * Releases the engine of the previous item when the new one needs another
 * kind: stops listening, pauses, then destroys it (detaches its media element,
 * flushes and ends its progress tracking) so two engines never share the surface.
 */
const retireOutgoing = (ctx: CoordinatorContext, nextKind: string) => {
  const { engine } = ctx
  if (!engine || engine.kind === nextKind) return
  ctx.stopEngine()
  ctx.stopEngine = () => {}
  engine.pause()
  ctx.engine = undefined
  void ctx.registry.release(engine.kind)
}

const getStartAt = (
  ctx: CoordinatorContext,
  state: ReturnType<CoordinatorContext['store']['getState']>,
  kind: string,
  isRestart: boolean
): number => {
  if (isRestart) return 0
  if (kind === 'manga') return Math.floor(state.playback.positionAt.position)
  const position = getPositionAt(state.playback, ctx.now())
  // Zero means "resume where I was", which would leave the room behind.
  return isInRoom() ? Math.max(position, ROOM_MIN_START) : position
}

/** Loads `uid` on its engine from the saved position and plays it. */
export const activate = async (
  ctx: CoordinatorContext,
  uid: string,
  isRestart: boolean
) => {
  const state = ctx.store.getState()
  const item = state.queue.items[uid]
  if (!item) return
  ctx.abort?.abort()
  retireOutgoing(ctx, item.kind)
  const mine = new AbortController()
  ctx.abort = mine
  ctx.activeUid = uid
  ctx.activeNonce = state.queue.restartNonce
  ctx.preloadedUid = undefined
  ctx.crossfadeUid = undefined
  ctx.gapless.reset()
  discardWarmed(ctx)
  ctx.hasStarted = false
  ctx.isSettling = true
  ctx.patch({
    details: undefined,
    durationSeconds: undefined,
    isLoading: true,
    isSwitching: false,
  })
  // A manga position is a page index: elapsed wall-clock time must not turn
  // it into a fraction or advance it, so only the anchored page is used.
  const startAt = getStartAt(ctx, state, item.kind, isRestart)
  // A restored (paused) item stays paused; anything else shows as loading.
  if (state.playback.status !== 'paused') ctx.setStatus('loading')
  try {
    const target = await ctx.registry.get(item.kind)
    if (mine.signal.aborted) return
    ctx.stopEngine()
    if (ctx.engine && ctx.engine !== target) ctx.engine.pause()
    ctx.engine = target
    const surface = ctx.getSurface()
    if (surface) target.attach(surface)
    target.setVolume(ctx.effectiveVolume())
    ctx.crossfader.settle(target)
    if (state.playback.rate !== 1) target.setRate(state.playback.rate)
    await target.load(item, { startAt, signal: mine.signal })
    if (mine.signal.aborted) return
    ctx.stopEngine = target.subscribe((event) => onEvent(ctx, event, item))
    ctx.syncPosition()
    ctx.isSettling = false
    ctx.patch({ isLoading: false })
    if (ctx.store.getState().playback.status === 'paused') return
    await target.play().then(
      () => {
        ctx.setStatus('playing')
        ctx.markStarted(item)
      },
      () => ctx.setStatus('paused')
    )
  } catch (error) {
    if (mine.signal.aborted || isAbort(error)) return
    ctx.isSettling = false
    ctx.patch({ isLoading: false })
    fail(ctx)
  } finally {
    if (ctx.abort === mine) ctx.isSettling = false
  }
}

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
