/**
 * Where the anchored confirmation goes.
 *
 * @module shared/components/confirm/placement
 */

const GAP = 12
const MARGIN = 8
/** Closest the caret's centre gets to a corner of the box. */
const CARET_INSET = 16

interface Box {
  width: number
  height: number
}

export interface ConfirmPlacement {
  side: 'below' | 'above'
  left: number
  top: number
  /** Centre of the caret, from the left edge of the box. */
  caretLeft: number
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max))

/** @returns `null` when the box fits neither below nor above the anchor. */
export const placeConfirm = (
  anchor: Box & { left: number; top: number },
  box: Box,
  viewport: Box
): ConfirmPlacement | null => {
  const below = anchor.top + anchor.height + GAP
  const above = anchor.top - GAP - box.height
  const fitsBelow = below + box.height <= viewport.height - MARGIN
  if (!fitsBelow && above < MARGIN) return null
  const left = clamp(
    anchor.left + anchor.width - box.width,
    MARGIN,
    viewport.width - MARGIN - box.width
  )
  const caretLeft = clamp(
    anchor.left + anchor.width / 2 - left,
    CARET_INSET,
    box.width - CARET_INSET
  )
  return {
    side: fitsBelow ? 'below' : 'above',
    left,
    top: fitsBelow ? below : above,
    caretLeft,
  }
}
