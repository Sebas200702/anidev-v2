/**
 * The next track being loaded ahead on a second engine.
 *
 * @module domains/player/services/coordinator/warm-slot
 * @remarks
 * Crossfade and gapless prepare one. When the current track is over (or
 * skipped) before it is ready, activation keeps loading that same engine
 * instead of throwing the download away and starting from zero.
 */
import type { MediaEngine, MediaItem } from '@player/types'
import type { Crossfader, Warmable } from './crossfade'

/** One track loading ahead. */
export interface WarmSlot {
  uid: string
  /** The engine once loaded; `undefined` when it could not load. */
  engine: Promise<MediaEngine | undefined>
  /** The engine since it exists, loaded or not. */
  spawned?: MediaEngine & Warmable
  /** It could not load. */
  hasFailed?: boolean
  /** Stops the load and drops the engine. */
  abort: AbortController
}

/** Starts loading `upcoming` silently. */
export const openWarmSlot = (
  crossfader: Crossfader,
  uid: string,
  upcoming: MediaItem
): WarmSlot => {
  const abort = new AbortController()
  const slot: WarmSlot = { uid, abort, engine: Promise.resolve(undefined) }
  slot.engine = crossfader.prepare(upcoming, abort.signal, (engine) => {
    slot.spawned = engine
  })
  void slot.engine.then((engine) => {
    slot.hasFailed = !engine
  })
  return slot
}

/** Drops the slot's engine, loaded or still loading. */
export const closeWarmSlot = (slot: WarmSlot | undefined): void => {
  if (!slot) return
  slot.abort.abort()
  void slot.engine.then((engine) => engine?.destroy())
}
