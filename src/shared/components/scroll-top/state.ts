/**
 * Visibility and reading progress of the scroll-top button.
 *
 * @module shared/components/scroll-top/state
 */
import { SCROLL_TOP_SHOW_VIEWPORTS } from './constants'

export interface ScrollTopMetrics {
  scrollTop: number
  clientHeight: number
  scrollHeight: number
}

export interface ScrollTopState {
  visible: boolean
  /** Scrolled share of the scroll range, `0..1`. */
  progress: number
}

/**
 * Derives the button state from the scroll container's metrics.
 *
 * @param metrics - Scroll offset and sizes of the shell container
 * @returns Whether to show the button and how far the page has been read
 *
 * @remarks
 * Progress is clamped so iOS overscroll bounce cannot push it out of range.
 * A page that does not scroll never shows the button.
 *
 * @example
 * ```typescript
 * getScrollTopState({ scrollTop: 1600, clientHeight: 800, scrollHeight: 4000 })
 * // { visible: true, progress: 0.5 }
 * ```
 */
export const getScrollTopState = ({
  scrollTop,
  clientHeight,
  scrollHeight,
}: ScrollTopMetrics): ScrollTopState => {
  const range = scrollHeight - clientHeight
  if (range <= 0) return { visible: false, progress: 0 }
  return {
    visible: scrollTop > clientHeight * SCROLL_TOP_SHOW_VIEWPORTS,
    progress: Math.min(Math.max(scrollTop / range, 0), 1),
  }
}
