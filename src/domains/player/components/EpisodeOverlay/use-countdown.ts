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
 * Becoming inactive resets it; `isPaused` freezes it and resumes from the
 * same point (hover or focus on a card).
 */
export const useCountdown = (
  totalMs: number,
  isActive: boolean,
  onDone: () => void,
  isPaused = false
): Countdown => {
  const [left, setLeft] = useState(totalMs)
  const done = useRef(onDone)
  done.current = onDone
  const remainingMs = useRef(totalMs)

  // biome-ignore lint/correctness/useExhaustiveDependencies: becoming inactive must reset the countdown
  useEffect(() => {
    remainingMs.current = totalMs
    setLeft(totalMs)
  }, [totalMs, isActive])

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new total restarts the ticker
  useEffect(() => {
    if (!isActive || isPaused) return
    let lastTick = Date.now()
    const timer = setInterval(() => {
      const now = Date.now()
      remainingMs.current = Math.max(remainingMs.current - (now - lastTick), 0)
      lastTick = now
      setLeft(remainingMs.current)
      if (remainingMs.current === 0) {
        clearInterval(timer)
        done.current()
      }
    }, TICK_MS)
    return () => clearInterval(timer)
  }, [totalMs, isActive, isPaused])

  return { seconds: Math.ceil(left / 1000), remaining: left / totalMs }
}
