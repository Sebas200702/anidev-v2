/**
 * Pure geometry of reordering the queue by drag and by keyboard.
 *
 * @module domains/player/utils/queue-reorder/util
 */

/** Distance from an edge, in px, where dragging starts auto-scrolling. */
export const SCROLL_EDGE_PX = 56

/** Fastest auto-scroll step, in px per frame. */
export const SCROLL_MAX_STEP_PX = 18

/**
 * Index where a dragged row lands: how many of the other rows have their
 * middle above the pointer.
 *
 * @param middles - Vertical middle of every row except the dragged one, in order
 */
export const getDropIndex = (
  middles: readonly number[],
  pointerY: number
): number => middles.filter((middle) => middle < pointerY).length

/**
 * Scroll step for a pointer inside a scroll area.
 *
 * @returns Negative to scroll up, positive to scroll down, 0 away from the edges
 */
export const getScrollStep = (
  pointerY: number,
  top: number,
  bottom: number
): number => {
  const scale = (distance: number) =>
    Math.ceil(
      SCROLL_MAX_STEP_PX *
        Math.min(1, (SCROLL_EDGE_PX - Math.max(distance, 0)) / SCROLL_EDGE_PX)
    )
  if (pointerY - top < SCROLL_EDGE_PX) return -scale(pointerY - top)
  if (bottom - pointerY < SCROLL_EDGE_PX) return scale(bottom - pointerY)
  return 0
}

/**
 * Target index for Alt+Up / Alt+Down on the row at `index`.
 *
 * @returns `undefined` when the row is already at that end
 */
export const getKeyboardTarget = (
  index: number,
  count: number,
  key: 'ArrowUp' | 'ArrowDown'
): number | undefined => {
  const target = key === 'ArrowUp' ? index - 1 : index + 1
  return target < 0 || target >= count ? undefined : target
}
