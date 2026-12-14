/**
 * Wheel panning of the manga reader.
 *
 * @module domains/player/utils/manga-zoom/wheel
 */
import { clampPan } from './util'
import type { Point, Size } from './util'

/**
 * Pan a wheel moves the page to, or `null` when the page cannot move that
 * way (it fits, or an edge is reached), so the event is left to scroll the
 * document instead of being swallowed by the reader.
 *
 * @example
 * getWheelPan({ x: 0, y: -200 }, 0, 100, viewport, page) // null at the bottom
 */
export const getWheelPan = (
  pan: Point,
  deltaX: number,
  deltaY: number,
  viewport: Size,
  content: Size
): Point | null => {
  const next = clampPan(
    { x: pan.x - deltaX, y: pan.y - deltaY },
    viewport,
    content
  )
  return next.x === pan.x && next.y === pan.y ? null : next
}
