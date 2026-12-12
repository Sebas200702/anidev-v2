/**
 * Zoom and pan math of the reader (no DOM).
 *
 * @module domains/player/utils/manga-zoom/util
 * @remarks
 * `zoom` is a multiplier over the fitted page (1 = fit); the pan is in
 * screen pixels from the centred position. Pointer handling lives in the
 * component, this module only decides numbers.
 */

/** How the page is fitted before any zoom. */
export type FitMode = 'width' | 'height' | 'original'

/** Width and height in pixels. */
export interface Size {
  width: number
  height: number
}

/** A point in pixels. */
export interface Point {
  x: number
  y: number
}

/** Zoom multiplier plus pan offset. */
export interface ZoomState {
  zoom: number
  pan: Point
}

/** Smallest zoom multiplier (the fitted page). */
export const MIN_ZOOM = 1

/** Largest zoom multiplier. */
export const MAX_ZOOM = 5

/** Zoom reached by a double tap from the fitted page. */
export const DOUBLE_TAP_ZOOM = 2.5

/** Scale that fits `page` in `viewport` per `mode`; 1 for unmeasured pages. */
export const fitScale = (mode: FitMode, viewport: Size, page: Size): number => {
  if (mode === 'original' || page.width <= 0 || page.height <= 0) return 1
  return mode === 'width'
    ? viewport.width / page.width
    : viewport.height / page.height
}

const clampAxis = (value: number, content: number, view: number): number => {
  const overflow = Math.max(0, (content - view) / 2)
  return Math.min(overflow, Math.max(-overflow, value)) || 0
}

/** Keeps the pan inside the overflow of `content`; small content is centred. */
export const clampPan = (pan: Point, viewport: Size, content: Size): Point => ({
  x: clampAxis(pan.x, content.width, viewport.width),
  y: clampAxis(pan.y, content.height, viewport.height),
})

/**
 * Zooms to `target`, keeping the content point under `focus` fixed.
 *
 * @param focus - Point relative to the viewport centre
 */
export const zoomAround = (
  state: ZoomState,
  target: number,
  focus: Point
): ZoomState => {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, target))
  const ratio = zoom / state.zoom
  return {
    zoom,
    pan: {
      x: focus.x - (focus.x - state.pan.x) * ratio,
      y: focus.y - (focus.y - state.pan.y) * ratio,
    },
  }
}

/** Double tap toggles between the fit and {@link DOUBLE_TAP_ZOOM}. */
export const nextDoubleTapZoom = (zoom: number): number =>
  zoom > MIN_ZOOM ? MIN_ZOOM : DOUBLE_TAP_ZOOM

/** Distance between two pointers, for pinch. */
export const pinchDistance = (a: Point, b: Point): number =>
  Math.hypot(a.x - b.x, a.y - b.y)
