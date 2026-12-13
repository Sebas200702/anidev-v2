/**
 * Sleep timer and A-B loop of the active music track.
 *
 * @module domains/player/services/coordinator/extras
 * @remarks
 * Both are coordinator commands (`ExtrasControls`) that act on the active
 * engine; their state lives in `services/music-extras`. A timed sleep ticks
 * four times a second, fades the volume over its last 20 s and pauses at the
 * deadline; the end-of-track and end-of-queue modes stop the advance instead.
 * The loop jumps back to A with a timer aimed at B (the engine's `timeupdate`
 * is too coarse), and is cleared when the track changes.
 */
import {
  type ExtrasControls,
  musicExtrasStore,
  patchMusicExtras,
} from '@player/services/music-extras'
import {
  getLoopDelayMs,
  isLoopActive,
  markLoopPoint,
  setLoopPoint,
} from '@player/utils/ab-loop'
import {
  createTimedSleep,
  getSleepStatus,
  shouldStopAtEnd,
} from '@player/utils/sleep-timer'
import type { CoordinatorContext } from './context'

const SLEEP_TICK_MS = 250

/** Commands and hooks of the sleep timer and the loop. */
export interface Extras extends ExtrasControls {
  /** Re-aims the loop jump; called on every `timeupdate`. */
  onTimeUpdate(): void
  /** `true` when the track that just ended stops the queue (sleep). */
  onEnded(): boolean
  /** `true` while the end of the track must not hand over to the next one. */
  blocksOverlap(): boolean
  /** Track changed: drops the loop. */
  reset(): void
  dispose(): void
}

/** Creates the extras of one coordinator. */
export const createExtras = (ctx: CoordinatorContext): Extras => {
  let ticker: ReturnType<typeof setInterval> | undefined
  let loopTimer: ReturnType<typeof setTimeout> | undefined

  const isLast = () => {
    const { queue } = ctx.store.getState()
    return queue.cursor >= queue.playOrder.length - 1
  }
  const position = () => ctx.engine?.getSnapshot().position ?? 0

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

  const clearLoopTimer = () => {
    clearTimeout(loopTimer)
    loopTimer = undefined
  }

  const jump = () => {
    const { a } = musicExtrasStore.getState().loop
    if (a === undefined || ctx.engine?.getSnapshot().status !== 'playing')
      return
    ctx.engine.seek(a)
    ctx.patch({ positionAt: { position: a, wallClock: ctx.now() } })
  }

  const aim = () => {
    clearLoopTimer()
    const { loop } = musicExtrasStore.getState()
    const delay = getLoopDelayMs(
      loop,
      position(),
      ctx.store.getState().playback.rate
    )
    if (delay !== undefined) loopTimer = setTimeout(jump, delay)
  }

  const setLoop = (loop: ReturnType<typeof markLoopPoint>) => {
    patchMusicExtras({ loop })
    aim()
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
    markLoop: () =>
      setLoop(markLoopPoint(musicExtrasStore.getState().loop, position())),
    setLoopPoint: (point) =>
      setLoop(
        setLoopPoint(musicExtrasStore.getState().loop, point, position())
      ),
    clearLoop: () => setLoop({}),
    onTimeUpdate() {
      if (isLoopActive(musicExtrasStore.getState().loop)) aim()
    },
    onEnded() {
      const { sleep } = musicExtrasStore.getState()
      if (!shouldStopAtEnd(sleep, isLast())) return false
      clearSleep()
      ctx.setStatus('ended')
      return true
    },
    blocksOverlap: () =>
      shouldStopAtEnd(musicExtrasStore.getState().sleep, isLast()) ||
      isLoopActive(musicExtrasStore.getState().loop),
    reset() {
      clearLoopTimer()
      patchMusicExtras({ loop: {} })
    },
    dispose() {
      clearLoopTimer()
      clearInterval(ticker)
      ticker = undefined
      patchMusicExtras({ sleep: undefined, sleepStatus: undefined, loop: {} })
    },
  }
}
