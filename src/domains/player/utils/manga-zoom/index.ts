/**
 * Public exports for the zoom math.
 *
 * @module domains/player/utils/manga-zoom
 */
export {
  DOUBLE_TAP_ZOOM,
  MAX_ZOOM,
  MIN_ZOOM,
  canPan,
  clampPan,
  getSpreadSize,
  getViewportRect,
  nextDoubleTapZoom,
  pinchDistance,
  zoomAround,
} from './util'
export { fitScale } from './fit'
export type { EffectiveFit } from './fit'
export type { FitMode, FractionRect, Point, Size, ZoomState } from './util'
export { getWheelPan } from './wheel'
