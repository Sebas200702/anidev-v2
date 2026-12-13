/**
 * Whether the device has a pointer that hovers, taken as "has a keyboard".
 *
 * @module domains/player/components/PrefsPanel/use-has-keyboard
 * @remarks
 * Defaults to `true` on the server and until measured, so the shortcut
 * section is hidden only on touch-only devices (FIG. 20).
 */
import { useEffect, useState } from 'react'

/** `false` on touch-only devices. */
export const useHasKeyboard = (): boolean => {
  const [hasKeyboard, setHasKeyboard] = useState(true)
  useEffect(() => {
    setHasKeyboard(window.matchMedia('(any-hover: hover)').matches)
  }, [])
  return hasKeyboard
}
