/**
 * Zoom and pan gestures (wheel, pinch, double tap) of the manga reader.
 *
 * @module domains/player/components/MangaReader/use-zoom-pan
 */
import {
  type Point,
  canPan,
  type Size,
  nextDoubleTapZoom,
  zoomAround,
  getWheelPan,
} from '@player/utils/manga-zoom'
import { type PointerEvent, useEffect, useRef } from 'react'
import { DOUBLE_TAP_MS, TAP_SLOP_PX, WHEEL_ZOOM_STEP } from './constants'
import type { ZoomPanOptions } from './types'
import { getTopPan, usePan } from './use-pan'
import { useTouchGesture } from './use-touch-gesture'
import { useWheel } from './use-wheel'

const centred = (point: Point, rect: DOMRect): Point => ({
  x: point.x - rect.left - rect.width / 2,
  y: point.y - rect.top - rect.height / 2,
})

/** Pan offset and the pointer handlers to spread on the viewport. */
export const useZoomPan = (options: ZoomPanOptions) => {
  const { viewport, content, zoom, anchorKey, onZoom, onTap, getZone } = options
  const pointers = useRef(new Map<number, Point>())
  const moved = useRef(0)
  const lastTap = useRef({ at: 0, x: 0, y: 0 })
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const scaled = { width: content.width * zoom, height: content.height * zoom }
  const { pan, update: setPan } = usePan(viewport, content, zoom, anchorKey)
  const update = (next: Point, size: Size = scaled) => setPan(next, size)
  const touchGesture = useTouchGesture({
    isPannable: canPan(viewport, content, zoom),
    onTap,
    getZone,
    onSwipe: options.onSwipe,
  })

  useEffect(() => () => clearTimeout(timer.current), [])

  const applyZoom = (target: number, focus: Point) => {
    const next = zoomAround({ zoom, pan }, target, focus)
    onZoom(next.zoom)
    const size = {
      width: content.width * next.zoom,
      height: content.height * next.zoom,
    }
    update(
      next.zoom === 1 ? getTopPan(size.height, viewport.height) : next.pan,
      size
    )
  }

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    })
    moved.current = 0
    if (event.pointerType !== 'mouse')
      touchGesture.down(event, pointers.current.size)
  }

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const previous = pointers.current.get(event.pointerId)
    if (!previous) return
    const point = { x: event.clientX, y: event.clientY }
    pointers.current.set(event.pointerId, point)
    const dx = point.x - previous.x
    const dy = point.y - previous.y
    moved.current += Math.abs(dx) + Math.abs(dy)
    if (canPan(viewport, content, zoom)) {
      update({ x: pan.x + dx, y: pan.y + dy })
    }
  }

  const onPointerCancel = (event: PointerEvent<HTMLElement>) => {
    pointers.current.delete(event.pointerId)
    touchGesture.release(pointers.current.size)
  }

  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    pointers.current.delete(event.pointerId)
    if (event.pointerType !== 'mouse') {
      touchGesture.up(event, pointers.current.size, moved.current)
      return
    }
    if (moved.current > TAP_SLOP_PX) return
    const rect = event.currentTarget.getBoundingClientRect()
    const focus = centred({ x: event.clientX, y: event.clientY }, rect)
    const isDouble = event.timeStamp - lastTap.current.at < DOUBLE_TAP_MS
    lastTap.current = {
      at: event.timeStamp,
      x: event.clientX,
      y: event.clientY,
    }
    clearTimeout(timer.current)
    if (isDouble) {
      lastTap.current.at = 0
      applyZoom(nextDoubleTapZoom(zoom), focus)
      return
    }
    const zone = getZone(event.clientX - rect.left, rect.width)
    timer.current = setTimeout(() => onTap(zone), DOUBLE_TAP_MS)
  }

  const onWheel = (event: WheelEvent, rect: DOMRect) => {
    if (event.ctrlKey) {
      event.preventDefault()
      applyZoom(
        zoom * (1 - event.deltaY * WHEEL_ZOOM_STEP),
        centred({ x: event.clientX, y: event.clientY }, rect)
      )
    } else if (canPan(viewport, content, zoom)) {
      // At an edge the wheel scrolls the document (the reader sits on a
      // page with content below it) instead of being swallowed.
      const next = getWheelPan(
        pan,
        event.deltaX,
        event.deltaY,
        viewport,
        scaled
      )
      if (!next) return
      event.preventDefault()
      update(next)
    }
  }

  useWheel(options.viewportRef, onWheel)

  return {
    pan,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
    },
  }
}
