/**
 * Width rules of the resizable mini-player card.
 *
 * @module domains/player/utils/mini-size/util
 * @remarks
 * The card keeps the 16:9 of its media because its height follows its width,
 * so only the width is stored and clamped here.
 */
import {
  MINI_LARGE_WIDTH_PX,
  MINI_MARGIN_PX,
  MINI_MAX_WIDTH_PX,
  MINI_MIN_WIDTH_PX,
  MINI_WIDTH_PX,
} from '@player/constants'

/** Clamps `width` to the card limits and to the viewport minus its margins. */
export const clampWidth = (width: number, viewportWidth: number): number => {
  const max = Math.min(MINI_MAX_WIDTH_PX, viewportWidth - MINI_MARGIN_PX * 2)
  return Math.round(Math.max(MINI_MIN_WIDTH_PX, Math.min(width, max)))
}

/** Width after dragging the corner handle `deltaX` px to the right. */
export const resizeWidth = (
  startWidth: number,
  deltaX: number,
  viewportWidth: number
): number => clampWidth(startWidth + deltaX, viewportWidth)

/** Double click: small to large, anything larger than the small width back. */
export const toggleWidth = (width: number, viewportWidth: number): number =>
  clampWidth(
    width <= MINI_WIDTH_PX ? MINI_LARGE_WIDTH_PX : MINI_WIDTH_PX,
    viewportWidth
  )
