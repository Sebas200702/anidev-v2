/**
 * Lazy in-process timer that runs the idle sweep.
 *
 * @module domains/party/services/sweeper/timer
 * @remarks
 * Started on the first room activity of the process instead of at boot, so it
 * needs no middleware or server hook and never runs where rooms are unused.
 * The timers are `unref`'d: they never keep the process alive.
 */
import { SWEEP_INTERVAL_SECONDS, SWEEP_START_DELAY_MS } from '@party/constants'
import { sweepIdleRooms } from './sweep'

let startTimer: ReturnType<typeof setTimeout> | undefined
let intervalTimer: ReturnType<typeof setInterval> | undefined

/** Starts the periodic sweep once per process; later calls do nothing. */
export const ensurePartySweeper = () => {
  if (startTimer || intervalTimer) return
  startTimer = setTimeout(() => {
    startTimer = undefined
    void sweepIdleRooms()
    intervalTimer = setInterval(
      () => void sweepIdleRooms(),
      SWEEP_INTERVAL_SECONDS * 1000
    )
    intervalTimer.unref()
  }, SWEEP_START_DELAY_MS)
  startTimer.unref()
}

/** Stops the periodic sweep (shutdown and tests). */
export const stopPartySweeper = () => {
  clearTimeout(startTimer)
  clearInterval(intervalTimer)
  startTimer = undefined
  intervalTimer = undefined
}
