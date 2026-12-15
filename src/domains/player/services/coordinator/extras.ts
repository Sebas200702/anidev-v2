/**
 * Sleep timer of the active music track.
 *
 * @module domains/player/services/coordinator/extras
 * @remarks
 * Both are coordinator commands (`ExtrasControls`) that act on the active
 * engine; their state lives in `services/music-extras`. A timed sleep ticks
 * four times a second, fades the volume over its last 20 s and pauses at the
 * deadline; the end-of-track and end-of-queue modes stop the advance instead.
 */
import {
  type ExtrasControls,
  musicExtrasStore,
  patchMusicExtras,
} from '@player/services/music-extras'
import {
  createTimedSleep,
  getSleepStatus,
  shouldStopAtEnd,
} from '@player/utils/sleep-timer'
import type { CoordinatorContext } from './context'

const SLEEP_TICK_MS = 250

/** Commands and hooks of the sleep timer. */
export interface Extras extends ExtrasControls {
  /** `true` when the track that just ended stops the queue (sleep). */
  onEnded(): boolean
  /** `true` while the end of the track must not hand over to the next one. */
  blocksOverlap(): boolean
  dispose(): void
}

/** Creates the extras of one coordinator. */
export const createExtras = (ctx: CoordinatorContext): Extras => {
  let ticker: ReturnType<typeof setInterval> | undefined

  const isLast = () => {
    const { queue } = ctx.store.getState()
    return queue.cursor >= queue.playOrder.length - 1
  }

  const clearSleep = () => {
    clearInterval(ticker)
    ticker = undefined
    patchMusicExtras({ sleep: undefined, sleepStatus: undefined })
    ctx.engine?.setVolume(ctx.effectiveVolume())
  }

  const tick = () => {
    const { sleep } = musicExtrasStore.getState()
    if (sleep?.kind !== 'time') return
    const status = getSleepStatus(sleep, ctx.now())
    if (status.phase === 'done') {
      ctx.setStatus('paused')
      return clearSleep()
    }
    patchMusicExtras({ sleepStatus: status })
    if (status.phase === 'fading')
      ctx.engine?.setVolume(ctx.effectiveVolume() * status.gain)
  }

  return {
    setSleep(choice) {
      clearInterval(ticker)
      const sleep =
        choice.kind === 'time'
          ? createTimedSleep(choice.minutes, ctx.now())
          : { kind: choice.kind }
      patchMusicExtras({ sleep, sleepStatus: getSleepStatus(sleep, ctx.now()) })
      if (sleep.kind === 'time') ticker = setInterval(tick, SLEEP_TICK_MS)
    },
    cancelSleep: clearSleep,
    onEnded() {
      const { sleep } = musicExtrasStore.getState()
      if (!shouldStopAtEnd(sleep, isLast())) return false
      clearSleep()
      ctx.setStatus('ended')
      return true
    },
    blocksOverlap: () =>
      shouldStopAtEnd(musicExtrasStore.getState().sleep, isLast()),
    dispose() {
      clearInterval(ticker)
      ticker = undefined
      patchMusicExtras({ sleep: undefined, sleepStatus: undefined })
    },
  }
}
