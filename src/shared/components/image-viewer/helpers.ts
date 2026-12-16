/**
 * Pure view math for the {@link ImageViewer}: zoom, rotation, pan and labels.
 *
 * @module shared/components/image-viewer/helpers
 * @remarks
 * No DOM access here, so every rule the controller applies is unit-tested.
 */
import {
  DOUBLE_TAP_ZOOM,
  KEY_ACTIONS,
  MAX_ZOOM,
  MIN_ZOOM,
  ROTATION_STEP,
  WHEEL_ZOOM_STEP,
  ZOOM_STEP,
} from './constants'
import type { PanBounds, Point, ViewTransform, ViewerAction } from './types'

const round = (value: number): number => Math.round(value * 100) / 100

/** Keeps a zoom level inside {@link MIN_ZOOM}…{@link MAX_ZOOM}. */
export const clampZoom = (zoom: number): number =>
  round(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom)))

/**
 * One button step in or out.
 *
 * @param direction - `1` zooms in, `-1` zooms out
 */
export const stepZoom = (zoom: number, direction: 1 | -1): number =>
  clampZoom(zoom + direction * ZOOM_STEP)

/** Wheel up (negative `deltaY`) zooms in; wheel down zooms out. */
export const wheelZoom = (zoom: number, deltaY: number): number => {
  if (deltaY === 0) return zoom
  return clampZoom(zoom + (deltaY < 0 ? WHEEL_ZOOM_STEP : -WHEEL_ZOOM_STEP))
}

/**
 * Zoom while pinching, proportional to how far the fingers spread.
 *
 * @param startZoom - Zoom when the second finger landed
 * @param startDistance - Finger distance at that moment (px)
 * @param distance - Current finger distance (px)
 */
export const pinchZoom = (
  startZoom: number,
  startDistance: number,
  distance: number
): number => {
  if (startDistance <= 0) return startZoom
  return clampZoom(startZoom * (distance / startDistance))
}

/** Distance between the first two pointers (px), 0 with fewer. */
export const spread = (points: Point[]): number => {
  const [first, second] = points
  if (!first || !second) return 0
  return Math.hypot(first.x - second.x, first.y - second.y)
}

/** Double click / tap: fitted → close-up, anything zoomed → fitted. */
export const toggleZoom = (zoom: number): number =>
  zoom > MIN_ZOOM ? MIN_ZOOM : DOUBLE_TAP_ZOOM

/**
 * One quarter turn, cumulative.
 *
 * @remarks
 * Not wrapped on purpose: `270 → 0` would animate a 270° spin backwards in
 * CSS, while `270 → 360` turns the same way the user asked.
 *
 * @param direction - `1` clockwise, `-1` counter-clockwise
 */
export const rotateBy = (rotation: number, direction: 1 | -1): number =>
  rotation + direction * ROTATION_STEP

/** An angle in `[0, 360)`, for labels: `-90` → `270`. */
export const normalizeRotation = (rotation: number): number =>
  ((rotation % 360) + 360) % 360

const clampAxis = (value: number, scaled: number, viewport: number) => {
  const limit = Math.max(0, (scaled - viewport) / 2)
  return Math.min(limit, Math.max(-limit, value)) || 0
}

/**
 * Limits the pan so the scaled image always covers the viewport center.
 *
 * @remarks
 * An axis that fits is locked at 0 (centered); an overflowing axis may move
 * by half its overflow. A quarter turn swaps the image's footprint.
 */
export const clampPan = (pan: Point, bounds: PanBounds): Point => {
  const { viewport, image, zoom, rotation } = bounds
  const isQuarterTurn = rotation % 180 !== 0
  const width = (isQuarterTurn ? image.height : image.width) * zoom
  const height = (isQuarterTurn ? image.width : image.height) * zoom
  return {
    x: clampAxis(pan.x, width, viewport.width),
    y: clampAxis(pan.y, height, viewport.height),
  }
}

/** Wraps an index around a list (prev on the first → last). */
export const wrapIndex = (index: number, length: number): number =>
  length > 0 ? ((index % length) + length) % length : 0

/** Visible counter, one-based: `"3 / 12"`. */
export const formatCounter = (index: number, total: number): string =>
  `${index + 1} / ${total}`

/** Zoom as a percentage: `1.25` → `"125%"`. */
export const formatZoom = (zoom: number): string => `${Math.round(zoom * 100)}%`

/** CSS transform: pan in screen space, then scale, then rotate. */
export const toTransform = ({ pan, zoom, rotation }: ViewTransform): string =>
  `translate(${pan.x}px, ${pan.y}px) scale(${zoom}) rotate(${rotation}deg)`

/** Maps a `KeyboardEvent.key` to a viewer action, if it is a shortcut. */
export const getKeyAction = (key: string): ViewerAction | undefined =>
  Object.hasOwn(KEY_ACTIONS, key) ? KEY_ACTIONS[key] : undefined
