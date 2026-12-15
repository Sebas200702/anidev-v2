/**
 * Visibility of the touch controls: a tap toggles them, time hides them.
 *
 * @module domains/player/components/TouchControls/use-touch-visibility
 * @remarks
 * Unlike the pointer bars there is no hover to wake them, so the state is
 * explicit. They hide on their own only while `canHide` (playing, with no
 * panel open) and come back whenever that stops being true.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

const HIDE_MS = 3500

/**
 * @param canHide - Whether the controls may fade on their own
 * @returns `isVisible`, `toggle` (a tap) and `wake` (a control was used)
 */
export const useTouchVisibility = (canHide: boolean) => {
  const [isVisible, setIsVisible] = useState(true)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const wake = useCallback(() => {
    clearTimeout(timer.current)
    if (canHide) timer.current = setTimeout(() => setIsVisible(false), HIDE_MS)
  }, [canHide])

  useEffect(() => {
    if (!canHide) setIsVisible(true)
  }, [canHide])
  useEffect(() => {
    if (isVisible) wake()
    return () => clearTimeout(timer.current)
  }, [isVisible, wake])

  const toggle = useCallback(() => setIsVisible((current) => !current), [])
  return { isVisible, toggle, wake }
}
