/**
 * Visibility of the touch controls: a tap toggles them, time hides them.
 *
 * @module domains/player/components/TouchControls/use-touch-visibility
 * @remarks
 * Unlike the pointer bars there is no hover to wake them, so the state is
 * explicit. They hide on their own only while `canHide` (playing, with no
 * panel open) and come back whenever that stops being true.
 */
import { useIdleTimer } from '@hooks/use-idle-timer'
import { useCallback, useState } from 'react'

const HIDE_MS = 3500

/**
 * @param canHide - Whether the controls may fade on their own
 * @returns `isVisible`, `toggle` (a tap) and `wake` (a control was used)
 */
export const useTouchVisibility = (canHide: boolean) => {
  const [isShown, setIsShown] = useState(true)
  const [couldHide, setCouldHide] = useState(canHide)
  const { isIdle, restart, reset } = useIdleTimer(HIDE_MS, {
    enabled: canHide,
  })

  // Derived from props during render: losing `canHide` shows the controls.
  if (couldHide !== canHide) {
    setCouldHide(canHide)
    if (!canHide) setIsShown(true)
  }

  const isVisible = isShown && !isIdle
  const toggle = useCallback(() => {
    setIsShown(!isVisible)
    if (!isVisible) reset()
  }, [isVisible, reset])

  return { isVisible, toggle, wake: restart }
}
