/**
 * Touch gesture of the paged reader: tap zones and swipe to turn.
 *
 * @module domains/player/components/MangaReader/use-touch-gesture
 * @remarks
 * Touch relies on the browser's own pinch zoom, so there is no custom pinch
 * or double tap: a tap acts at once. A gesture that ever had a second
 * finger, or that happens while the page is natively zoomed, never turns
 * the page.
 */
import type { TapZone } from '@player/utils/manga-view'
import { type PointerEvent, useRef } from 'react'
import { TOUCH_TAP_SLOP_PX } from './constants'
import { isNativeZoomed } from './use-native-zoom'

interface TouchGestureOptions {
  /** Custom zoom is active and the page pans under the finger. */
  isPannable: boolean
  onTap: (zone: TapZone) => void
  getZone: (x: number, width: number) => TapZone
  onSwipe?: (deltaX: number, deltaY: number) => void
}

/** Handlers fed by the pointer events of non-mouse pointers. */
export const useTouchGesture = (options: TouchGestureOptions) => {
  const state = useRef({ x: 0, y: 0, isMulti: false })

  /** `count` is the number of pointers down, this one included. */
  const down = (event: PointerEvent<HTMLElement>, count: number) => {
    if (count === 1) {
      state.current = { x: event.clientX, y: event.clientY, isMulti: false }
    } else state.current.isMulti = true
  }

  /** Forgets the multi-finger flag once every finger is up. */
  const release = (remaining: number) => {
    if (remaining === 0) state.current.isMulti = false
  }

  /** `remaining` pointers are still down after this one lifted. */
  const up = (
    event: PointerEvent<HTMLElement>,
    remaining: number,
    moved: number
  ) => {
    const { x, y, isMulti } = state.current
    release(remaining)
    if (remaining > 0 || isMulti || isNativeZoomed()) return
    if (moved > TOUCH_TAP_SLOP_PX) {
      if (!options.isPannable)
        options.onSwipe?.(event.clientX - x, event.clientY - y)
      return
    }
    const rect = event.currentTarget.getBoundingClientRect()
    options.onTap(options.getZone(event.clientX - rect.left, rect.width))
  }

  return { down, release, up }
}
