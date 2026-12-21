/**
 * "Idle after N ms" timer, optionally woken by document events.
 *
 * @module shared/hooks/use-idle-timer
 */
import { useCallback, useEffect, useRef, useState } from 'react'

const NO_EVENTS: readonly string[] = []

type IdleTimerOptions = {
  /** While `false` the timer is stopped and `isIdle` is `false`. */
  enabled?: boolean
  /** Document events that wake it; pass a stable (module-level) array. */
  events?: readonly string[]
}

/**
 * @param delayMs - Quiet time before `isIdle` turns `true`
 * @returns `isIdle`; `restart` re-arms the timer and leaves `isIdle` as is;
 * `reset` also clears `isIdle` (what a listened event does)
 */
export const useIdleTimer = (
  delayMs: number,
  { enabled = true, events = NO_EVENTS }: IdleTimerOptions = {}
) => {
  const [isIdle, setIsIdle] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const restart = useCallback(() => {
    clearTimeout(timer.current)
    if (enabled) timer.current = setTimeout(() => setIsIdle(true), delayMs)
  }, [enabled, delayMs])

  const reset = useCallback(() => {
    setIsIdle(false)
    restart()
  }, [restart])

  useEffect(() => {
    reset()
    for (const name of events) document.addEventListener(name, reset)
    return () => {
      clearTimeout(timer.current)
      for (const name of events) document.removeEventListener(name, reset)
    }
  }, [reset, events])

  return { isIdle: enabled && isIdle, restart, reset }
}
