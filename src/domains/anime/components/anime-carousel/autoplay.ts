/**
 * Pausable autoplay timer for the anime carousel.
 *
 * @module domains/anime/components/anime-carousel/autoplay
 * @remarks
 * Several independent reasons can hold the carousel (hover, focus, the pause
 * button); it runs only while none does, and resumes with the time that was
 * left instead of starting over, matching the frozen CSS progress bar.
 */

export type PauseReason = 'hover' | 'focus' | 'user'

export interface Autoplay {
  /** Starts a full interval from now (after any navigation). */
  restart: () => void
  hold: (reason: PauseReason) => void
  release: (reason: PauseReason) => void
  isPaused: () => boolean
  stop: () => void
}

/**
 * Creates the timer; it does not start until {@link Autoplay.restart}.
 *
 * @param onElapsed - Called when an interval completes (advance the slide)
 * @param intervalMs - Length of one interval
 * @param onPauseChange - Called with the new paused state when it flips
 */
export const createAutoplay = (
  onElapsed: () => void,
  intervalMs: number,
  onPauseChange: (isPaused: boolean) => void
): Autoplay => {
  const reasons = new Set<PauseReason>()
  let timer: ReturnType<typeof setTimeout> | undefined
  let remaining = intervalMs
  let startedAt = 0

  const schedule = () => {
    clearTimeout(timer)
    startedAt = Date.now()
    timer = setTimeout(onElapsed, remaining)
  }

  const setReason = (reason: PauseReason, isHeld: boolean) => {
    const wasPaused = reasons.size > 0
    if (isHeld) reasons.add(reason)
    else reasons.delete(reason)
    const isPaused = reasons.size > 0
    if (wasPaused === isPaused) return
    if (isPaused) {
      clearTimeout(timer)
      remaining -= Date.now() - startedAt
    } else {
      schedule()
    }
    onPauseChange(isPaused)
  }

  return {
    restart: () => {
      remaining = intervalMs
      if (reasons.size === 0) schedule()
    },
    hold: (reason) => setReason(reason, true),
    release: (reason) => setReason(reason, false),
    isPaused: () => reasons.size > 0,
    stop: () => clearTimeout(timer),
  }
}
