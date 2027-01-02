/**
 * Gapless hand-over between two music tracks when the crossfade is off.
 *
 * @module domains/player/services/coordinator/gapless
 * @remarks
 * The last 10 s of a track prepare the next one on a second engine (loaded,
 * zero gain, not playing). A timer aimed at the end, re-aimed on every
 * `timeupdate`, starts it a few milliseconds early so the output has no
 * silence; the outgoing engine plays its last samples and is retired. When
 * the second engine is not ready in time nothing starts and the regular
 * "ended" path loads the next track.
 */
import {
  GAPLESS_FADE_MS,
  getGaplessDelayMs,
  shouldPrepareGapless,
} from '@player/utils/gapless'
import { isInRoom } from '@player/services/room-state'
import type { MediaItem } from '@player/types'
import { canAdvanceByItself } from './auto-advance'
import type { CoordinatorContext } from './context'
import { handOver } from './lookahead'
import { getCrossfadeSeconds, getNextUid } from './preload'
import { closeWarmSlot, openWarmSlot, type WarmSlot } from './warm-slot'

/** Hooks of the gapless hand-over. */
export interface Gapless {
  /** Prepares and schedules the hand-over; called on every `timeupdate`. */
  onTimeUpdate(item: MediaItem): void
  /** Drops the prepared engine and the timer (track change, teardown). */
  reset(): void
  /** Hands over the engine loading `uid`, ready or not, and forgets it. */
  take(uid: string): WarmSlot | undefined
}

/** Creates the gapless helper of one coordinator. */
export const createGapless = (ctx: CoordinatorContext): Gapless => {
  let prepared: WarmSlot | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  const discard = () => {
    clearTimeout(timer)
    timer = undefined
    closeWarmSlot(prepared)
    prepared = undefined
  }

  const fire = async (item: MediaItem, uid: string) => {
    const mine = ctx.abort
    const slot = prepared
    const outgoing = ctx.engine
    if (slot?.uid !== uid || !mine || !outgoing) return
    const engine = await slot.engine
    if (!engine || prepared !== slot) return
    if (ctx.abort !== mine || ctx.activeUid !== item.uid) return
    const { playback } = ctx.store.getState()
    // A mode switch pauses the outgoing element: the next timeupdate retries.
    if (playback.status !== 'playing' || playback.isSwitching) return
    prepared = undefined
    ctx.crossfadeUid = uid
    const started = await ctx.crossfader.start(
      engine,
      uid,
      outgoing,
      GAPLESS_FADE_MS / 1000,
      false
    )
    handOver(ctx, item, mine, started)
  }

  return {
    reset: discard,
    take(uid) {
      if (prepared?.uid !== uid) return undefined
      const slot = prepared
      prepared = undefined
      return slot
    },
    onTimeUpdate(item) {
      const { engine, abort } = ctx
      const { queue, prefs, playback } = ctx.store.getState()
      const uid = getNextUid(queue)
      const upcoming = uid === undefined ? undefined : queue.items[uid]
      const isEligible =
        !isInRoom() &&
        engine &&
        abort &&
        upcoming &&
        uid !== ctx.crossfadeUid &&
        playback.status === 'playing' &&
        !playback.isSwitching &&
        canAdvanceByItself(item, prefs, queue) &&
        upcoming.kind === 'music' &&
        item.kind === 'music' &&
        getCrossfadeSeconds(prefs.crossfadeSeconds, item, upcoming) === 0 &&
        !ctx.crossfader.isBusy &&
        !ctx.extras.blocksOverlap()
      if (!isEligible || uid === undefined) return discard()
      const { position, duration } = engine.getSnapshot()
      if (!shouldPrepareGapless(position, duration)) return
      if (prepared && prepared.uid !== uid) discard()
      prepared ??= openWarmSlot(ctx.crossfader, uid, upcoming)
      const delay = getGaplessDelayMs(position, duration, playback.rate)
      clearTimeout(timer)
      if (delay !== undefined)
        timer = setTimeout(() => void fire(item, uid), delay)
    },
  }
}
