/**
 * Keeps the toasts off controls in their corner: the mini player on desktop,
 * the confirmation anywhere.
 *
 * @module shared/components/toaster/position
 */

const EDGE = 16
const WIDTH = 440
const GAP = 8
/** Height three toasts can take from the bottom edge. */
const STACK = 320
/** Least room above the obstacle to put the toasts there. */
const ROOM = 280

interface Rect {
  left: number
  top: number
  right: number
  bottom: number
}

/** Offsets (px) for the toaster; empty means its default corner. */
export const placeAroundMini = (
  mini: Rect | undefined,
  viewport: { width: number; height: number }
): { bottom?: number; right?: number } => {
  if (!mini || mini.right <= mini.left) return {}
  const inColumn = mini.right > viewport.width - EDGE - WIDTH
  const inStack = mini.bottom > viewport.height - STACK
  if (!inColumn || !inStack) return {}
  if (mini.top >= ROOM) return { bottom: viewport.height - mini.top + GAP }
  if (mini.left < WIDTH + EDGE + GAP) return {}
  return { right: viewport.width - mini.left + GAP }
}
