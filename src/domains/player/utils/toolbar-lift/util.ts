/**
 * How far the site toolbar must rise to clear the mini-player card.
 *
 * @module domains/player/utils/toolbar-lift/util
 */
import {
  TOOLBAR_BOTTOM_ZONE_PX,
  TOOLBAR_LIFT_GAP_PX,
  TOOLBAR_ZONE_PX,
} from './constants'

/**
 * Distance from the viewport bottom the toolbar must clear.
 *
 * @param card - Card rect in viewport pixels
 * @param viewport - Viewport size
 * @returns `0` unless the card sits in the bottom-right corner
 */
export const getToolbarLift = (
  card: { top: number; right: number; bottom: number },
  viewport: { width: number; height: number }
): number => {
  const isInCorner =
    card.right > viewport.width - TOOLBAR_ZONE_PX &&
    card.bottom > viewport.height - TOOLBAR_BOTTOM_ZONE_PX
  return isInCorner
    ? Math.ceil(viewport.height - card.top + TOOLBAR_LIFT_GAP_PX)
    : 0
}
