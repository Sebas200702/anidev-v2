/**
 * Pausable autoplay timer for the anime carousel.
 *
 * @module domains/anime/components/anime-carousel/autoplay
 * @remarks
 * Several independent reasons can hold the carousel (hover, focus, the pause
 * button, a hidden page); it runs only while none does, and resumes with the time that was
 * left instead of starting over, matching the frozen CSS progress bar.
 */

export type PauseReason = 'hover' | 'focus' | 'user' | 'hidden'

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

  /** Applies a change to the reasons; freezes or resumes the timer on a flip. */
  const updateReasons = (change: () => void) => {
    const wasPaused = reasons.size > 0
    change()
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

  const addPauseReason = (reason: PauseReason) =>
    updateReasons(() => reasons.add(reason))

  const removePauseReason = (reason: PauseReason) =>
    updateReasons(() => reasons.delete(reason))

  return {
    restart: () => {
      remaining = intervalMs
      if (reasons.size === 0) schedule()
    },
    hold: addPauseReason,
    release: removePauseReason,
    isPaused: () => reasons.size > 0,
    stop: () => clearTimeout(timer),
  }
}
