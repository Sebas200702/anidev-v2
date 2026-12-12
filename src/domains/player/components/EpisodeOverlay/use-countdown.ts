/**
 * Countdown for the overlay cards.
 *
 * @module domains/player/components/EpisodeOverlay/use-countdown
 */
import { useEffect, useRef, useState } from 'react'

const TICK_MS = 100

/** State of {@link useCountdown}. */
export interface Countdown {
  /** Whole seconds left, rounded up. */
  seconds: number
  /** Share (0-1) of the countdown left. */
  remaining: number
}

/**
 * Counts down `totalMs` while `isActive`; calls `onDone` once at zero.
 * Becoming inactive resets it.
 */
export const useCountdown = (
  totalMs: number,
  isActive: boolean,
  onDone: () => void
): Countdown => {
  const [left, setLeft] = useState(totalMs)
  const done = useRef(onDone)
  done.current = onDone

  useEffect(() => {
    setLeft(totalMs)
    if (!isActive) return
    const startedAt = Date.now()
    const timer = setInterval(() => {
      const next = Math.max(totalMs - (Date.now() - startedAt), 0)
      setLeft(next)
      if (next === 0) {
        clearInterval(timer)
        done.current()
      }
    }, TICK_MS)
    return () => clearInterval(timer)
  }, [totalMs, isActive])

  return { seconds: Math.ceil(left / 1000), remaining: left / totalMs }
}
