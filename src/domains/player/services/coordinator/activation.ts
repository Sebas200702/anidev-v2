/**
 * Item activation: load an engine for the current item, or go on with the one
 * already loading it.
 *
 * @module domains/player/services/coordinator/activation
 */
import { isInRoom } from '@player/services/room-state'
import { getPositionAt } from '@player/utils/playback-position'
import type { MediaItem } from '@player/types'
import type { CoordinatorContext } from './context'
import { fail, onEvent } from './events'
import { discardWarmed } from './lookahead'
import { claimWarmSlot, continueWarmSlot } from './take-warm'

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

/** Loads `item` on the engine of its kind; `undefined` when superseded. */
const loadOnEngine = async (
  ctx: CoordinatorContext,
  item: MediaItem,
  startAt: number,
  rate: number,
  signal: AbortSignal
) => {
  if (signal.aborted) return undefined
  const target = await ctx.registry.get(item.kind)
  if (signal.aborted) return undefined
  ctx.stopEngine()
  if (ctx.engine && ctx.engine !== target) ctx.engine.pause()
  ctx.engine = target
  const surface = ctx.getSurface()
  if (surface) target.attach(surface)
  target.setVolume(ctx.effectiveVolume())
  ctx.crossfader.settle(target)
  if (rate !== 1) target.setRate(rate)
  await target.load(item, { startAt, signal })
  return target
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
  const slot = isRestart ? undefined : claimWarmSlot(ctx, uid)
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
    const { rate } = state.playback
    const target =
      (slot && (await continueWarmSlot(ctx, slot, item, mine.signal))) ??
      (await loadOnEngine(ctx, item, startAt, rate, mine.signal))
    if (!target || mine.signal.aborted) return
    if (slot && rate !== 1) target.setRate(rate)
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
