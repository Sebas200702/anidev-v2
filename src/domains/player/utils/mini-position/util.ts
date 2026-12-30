/**
 * Pure geometry of the movable mini-player.
 *
 * @module domains/player/utils/mini-position/util
 * @remarks
 * The saved position is a pair of percentages of the **travel range**: 0 is
 * the top/left limit and 100 the bottom/right limit once the card size, the
 * safe margin and the sticky header are subtracted. It therefore survives
 * resizes, rotation and reloads without ever leaving the viewport.
 */
import { clientText } from '@shared/i18n/translate/client'
import { MINI_KEY_STEP_PX, MINI_MARGIN_PX } from '@player/constants'
import type { MiniPlace } from '@player/types'

/** Position as percentages (0-100) of the travel range. */
export interface PercentPosition {
  x: number
  y: number
}

/** Position of the card's top-left corner in viewport pixels. */
export interface PixelPosition {
  left: number
  top: number
}

/** What the geometry depends on. */
export interface MiniFrame {
  viewport: { width: number; height: number }
  size: { width: number; height: number }
  /** Space reserved at the top (the sticky header). */
  topInset: number
}

const clampPercent = (value: number) => Math.min(Math.max(value, 0), 100)

const getRange = ({ viewport, size, topInset }: MiniFrame) => ({
  minLeft: MINI_MARGIN_PX,
  minTop: topInset,
  spanX: Math.max(viewport.width - size.width - MINI_MARGIN_PX * 2, 0),
  spanY: Math.max(viewport.height - size.height - MINI_MARGIN_PX - topInset, 0),
})

/** Converts a percentage position to pixels. */
export const toPixels = (
  position: PercentPosition,
  frame: MiniFrame
): PixelPosition => {
  const { minLeft, minTop, spanX, spanY } = getRange(frame)
  return {
    left: minLeft + (clampPercent(position.x) / 100) * spanX,
    top: minTop + (clampPercent(position.y) / 100) * spanY,
  }
}

/** Converts pixels to a percentage position, clamped to the travel range. */
export const toPercent = (
  pixels: PixelPosition,
  frame: MiniFrame
): PercentPosition => {
  const { minLeft, minTop, spanX, spanY } = getRange(frame)
  return {
    x: spanX === 0 ? 0 : clampPercent(((pixels.left - minLeft) / spanX) * 100),
    y: spanY === 0 ? 0 : clampPercent(((pixels.top - minTop) / spanY) * 100),
  }
}

/** Where each corner is on the travel range. */
const CORNERS: Record<Exclude<MiniPlace, 'free'>, PercentPosition> = {
  'bottom-right': { x: 100, y: 100 },
  'bottom-left': { x: 0, y: 100 },
  'top-right': { x: 100, y: 0 },
  'top-left': { x: 0, y: 0 },
}

/** The corner closest to `position`. */
export const nearestCorner = ({
  x,
  y,
}: PercentPosition): Exclude<MiniPlace, 'free'> =>
  `${y < 50 ? 'top' : 'bottom'}-${x < 50 ? 'left' : 'right'}`

/**
 * Where the card sits: the chosen corner, or `position` (where it was dropped)
 * when the place is free.
 */
export const placePosition = (
  position: PercentPosition,
  place: MiniPlace
): PercentPosition => (place === 'free' ? position : CORNERS[place])

/** Keys the keyboard alternative understands (with Alt held). */
export type MoveKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight'

/**
 * Moves the card by one key press: 16 px, or to the matching edge/corner
 * with Shift.
 */
export const moveByKey = (
  position: PercentPosition,
  key: MoveKey,
  isShift: boolean,
  frame: MiniFrame
): PercentPosition => {
  if (isShift) {
    if (key === 'ArrowUp') return { ...position, y: 0 }
    if (key === 'ArrowDown') return { ...position, y: 100 }
    return { ...position, x: key === 'ArrowLeft' ? 0 : 100 }
  }
  const pixels = toPixels(position, frame)
  const delta = {
    ArrowUp: [0, -MINI_KEY_STEP_PX],
    ArrowDown: [0, MINI_KEY_STEP_PX],
    ArrowLeft: [-MINI_KEY_STEP_PX, 0],
    ArrowRight: [MINI_KEY_STEP_PX, 0],
  }[key]
  return toPercent(
    { left: pixels.left + delta[0], top: pixels.top + delta[1] },
    frame
  )
}

const describeAxis = (value: number, low: string, high: string): string => {
  if (value < 34) return low
  return value > 66 ? high : ''
}

/** Description of a position, announced through `aria-live`. */
export const describePosition = ({ x, y }: PercentPosition): string => {
  const horizontal = describeAxis(x, 'left', 'right')
  const vertical = describeAxis(y, 'top', 'bottom')
  if (vertical && horizontal)
    return clientText(`at the ${vertical} ${horizontal}`)
  if (vertical) return clientText(`at the ${vertical}`)
  if (horizontal) return clientText(`on the ${horizontal}`)
  return clientText('in the middle')
}
