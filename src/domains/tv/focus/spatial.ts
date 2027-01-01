/**
 * Spatial navigation: which box an arrow key reaches.
 *
 * @module domains/tv/focus/spatial
 * @remarks
 * Pure. The nearest *line* of boxes in the direction wins first (the next
 * row, the next column), and only then the box best aligned with the one in
 * focus. Scoring distance and alignment together would skip a short row whose
 * boxes all sit on the other side of the screen.
 */
import type { Box, Direction } from './types'

/** Boxes may overlap by this share of their size and still be "after". */
const OVERLAP = 0.5

/** Times wider than a box that the one in focus has to be to count as a bar. */
const WIDE = 3

/** How far off its line, in its own heights, left and right still look. */
const REACH = 8

const isHorizontal = (direction: Direction): boolean =>
  direction === 'left' || direction === 'right'

/** `box` seen so that every direction reads as "down". */
const normalize = (box: Box, direction: Direction): Box => {
  const { left, top, right, bottom } = box
  if (direction === 'down') return box
  if (direction === 'up') return { left, right, top: -bottom, bottom: -top }
  return direction === 'right'
    ? { left: top, right: bottom, top: left, bottom: right }
    : { left: top, right: bottom, top: -right, bottom: -left }
}

const isAfter = (from: Box, box: Box): boolean => {
  const size = Math.min(from.bottom - from.top, box.bottom - box.top)
  return box.top >= from.bottom - size * OVERLAP && box.top > from.top
}

/** Distance across the direction, 0 while the two boxes face each other. */
const getSideGap = (from: Box, box: Box): number =>
  Math.max(0, box.left - from.right, from.left - box.right)

/**
 * How far out of line two boxes are. Under a much wider box (the search
 * field) everything is in line, and the eye starts at its left.
 */
const getMisalignment = (from: Box, box: Box): number =>
  from.right - from.left > (box.right - box.left) * WIDE
    ? Math.abs(box.left - from.left)
    : Math.abs((box.left + box.right) / 2 - (from.left + from.right) / 2)

/**
 * Index of the box reached from `from`, or `-1` when nothing is there.
 *
 * @param from - Box in focus
 * @param boxes - Every other box that can take the focus
 * @example
 * pickNext(card, [cardOnTheRight, cardBelow], 'right') // 0
 */
export const pickNext = (
  from: Box,
  boxes: readonly Box[],
  direction: Direction
): number => {
  const origin = normalize(from, direction)
  const ahead = boxes
    .map((box, index) => ({ box: normalize(box, direction), index }))
    .filter(({ box }) => isAfter(origin, box))
  // Left and right stay on the line of the focused box while it has one.
  const facing = isHorizontal(direction)
    ? ahead.filter(({ box }) => getSideGap(origin, box) === 0)
    : []
  const reach = isHorizontal(direction)
    ? (origin.right - origin.left) * REACH
    : Infinity
  const pool =
    facing.length > 0
      ? facing
      : ahead.filter(({ box }) => getSideGap(origin, box) <= reach)
  if (pool.length === 0) return -1

  const nearest = pool.reduce(
    (a, b) => (b.box.top < a.box.top ? b : a),
    pool[0]
  ).box
  const lineEnd = nearest.top + (nearest.bottom - nearest.top) * OVERLAP
  return pool
    .filter(({ box }) => box.top <= lineEnd)
    .toSorted(
      (a, b) =>
        getSideGap(origin, a.box) - getSideGap(origin, b.box) ||
        getMisalignment(origin, a.box) - getMisalignment(origin, b.box)
    )[0].index
}
