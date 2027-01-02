/**
 * Gives a connected sender its time before the TV does something itself.
 *
 * @module domains/player/cast/tv-solo/patience
 */

/** Time a connected sender has to load what comes next. */
export const PATIENCE_MS = 25_000

export const createPatience = (isAlone: () => boolean) => {
  let timer: ReturnType<typeof setTimeout> | undefined
  let pending: (() => void) | undefined
  const stop = () => {
    clearTimeout(timer)
    pending = undefined
  }
  /** Nobody is coming: what was waited for is done now. */
  const end = () => {
    const act = pending
    stop()
    act?.()
  }
  return {
    stop,
    end,
    isWaiting: () => pending !== undefined,
    turn(act: () => void) {
      stop()
      if (isAlone()) return act()
      pending = act
      timer = setTimeout(end, PATIENCE_MS)
    },
  }
}
