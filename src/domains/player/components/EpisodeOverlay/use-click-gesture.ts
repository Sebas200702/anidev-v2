/**
 * Single versus double click on the episode picture.
 *
 * @module domains/player/components/EpisodeOverlay/use-click-gesture
 * @remarks
 * A single click waits out the double-click window before it fires, so a
 * double click never toggles playback first (no pause/play flicker). Keyboard
 * activation (`detail === 0`) fires at once: there is no double press.
 */
import { type MouseEvent, useCallback, useEffect, useRef } from 'react'

/** Double-click window in milliseconds. */
export const DOUBLE_CLICK_MS = 250

/**
 * Returns a click handler that routes to `onSingle` or `onDouble`.
 *
 * @param onSingle - Runs for a lone click, after the window
 * @param onDouble - Runs for two clicks inside the window
 */
export const useClickGesture = (onSingle: () => void, onDouble: () => void) => {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  return useCallback(
    (event: MouseEvent) => {
      if (event.detail === 0) return onSingle()
      if (timer.current !== undefined) {
        clearTimeout(timer.current)
        timer.current = undefined
        return onDouble()
      }
      timer.current = setTimeout(() => {
        timer.current = undefined
        onSingle()
      }, DOUBLE_CLICK_MS)
    },
    [onSingle, onDouble]
  )
}
