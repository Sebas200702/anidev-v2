/**
 * Press and hold on the picture to play at double speed.
 *
 * @module domains/player/components/EpisodeOverlay/hold-fast
 * @remarks
 * Plain state, so it works without a component: `press` starts counting,
 * `release` puts the speed back, and `takeClick` tells the click that ends a
 * hold apart from a click, so releasing never pauses the video.
 */

/** Time a press has to last to count as a hold. */
export const HOLD_MS = 500

/** Speed while holding. */
export const HOLD_RATE = 2

interface HoldFastDeps {
  isEnabled: () => boolean
  getRate: () => number
  setRate: (rate: number) => void
  holdMs?: number
}

export const createHoldFast = ({
  isEnabled,
  getRate,
  setRate,
  holdMs = HOLD_MS,
}: HoldFastDeps) => {
  let timer: ReturnType<typeof setTimeout> | undefined
  let previous: number | undefined
  let isClickPending = false
  return {
    press() {
      clearTimeout(timer)
      isClickPending = false
      if (!isEnabled()) return
      timer = setTimeout(() => {
        previous = getRate()
        isClickPending = true
        setRate(HOLD_RATE)
      }, holdMs)
    },
    release() {
      clearTimeout(timer)
      if (previous === undefined) return
      setRate(previous)
      previous = undefined
    },
    /** Whether the click that just came is the end of a hold. */
    takeClick() {
      const wasHold = isClickPending
      isClickPending = false
      return wasHold
    },
  }
}
