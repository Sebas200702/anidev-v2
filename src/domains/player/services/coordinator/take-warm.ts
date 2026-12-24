/**
 * Goes on with the engine that was already loading the item.
 *
 * @module domains/player/services/coordinator/take-warm
 */
import { isInRoom } from '@player/services/room-state'
import type { MediaEngine, MediaItem } from '@player/types'
import type { CoordinatorContext } from './context'
import { closeWarmSlot, type WarmSlot } from './warm-slot'

/** Takes the slot that loads `uid` out of the look-ahead, if there is one. */
export const claimWarmSlot = (
  ctx: CoordinatorContext,
  uid: string
): WarmSlot | undefined => {
  if (isInRoom()) return undefined
  if (ctx.warmed?.uid !== uid) return ctx.gapless.take(uid)
  const slot = ctx.warmed
  ctx.warmed = undefined
  return slot
}

/**
 * Makes the slot's engine the active one and waits until it can play.
 *
 * @remarks
 * The outgoing engine goes first: its download would compete with this one.
 * @returns `undefined` when it could not load; the item then loads as usual
 */
export const continueWarmSlot = async (
  ctx: CoordinatorContext,
  slot: WarmSlot,
  item: MediaItem,
  signal: AbortSignal
): Promise<MediaEngine | undefined> => {
  if (!slot.spawned || slot.hasFailed) {
    closeWarmSlot(slot)
    return undefined
  }
  signal.addEventListener('abort', () => slot.abort.abort(), { once: true })
  ctx.stopEngine()
  ctx.stopEngine = () => {}
  ctx.engine?.pause()
  ctx.engine = undefined
  void ctx.registry.release(item.kind)
  // From here its mode buttons and notices are the ones on screen.
  slot.spawned.publish?.()
  const engine = await slot.engine
  if (!engine) return undefined
  if (signal.aborted) {
    engine.destroy()
    return undefined
  }
  ctx.registry.adopt(item.kind, engine)
  ctx.engine = engine
  if (engine.fadeTo) engine.fadeTo(ctx.effectiveVolume(), 0)
  else engine.setVolume(ctx.effectiveVolume())
  return engine
}
