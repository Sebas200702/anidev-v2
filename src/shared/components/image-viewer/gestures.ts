/**
 * Pointer, wheel and double-click gestures of the {@link ImageViewer}.
 *
 * @module shared/components/image-viewer/gestures
 * @remarks
 * Pointer events cover mouse, pen and touch with one code path: one pointer
 * pans while zoomed and swipes between images otherwise, two pointers pinch. A tap that lands on the stage
 * itself — not the image — is a backdrop tap and closes the viewer.
 */
import { DOUBLE_TAP_MS, MIN_ZOOM, TAP_SLOP_PX } from './constants'
import { pinchZoom, spread, toggleZoom, wheelZoom } from './helpers'
import type { Point, ViewTransform } from './types'

/** What the gestures need from the controller. */
export interface GestureHost {
  stage: HTMLElement
  image: HTMLImageElement
  getView: () => ViewTransform
  setView: (patch: Partial<ViewTransform>) => void
  setDragging: (isDragging: boolean) => void
  /** Horizontal travel of a swipe in progress. */
  swipe: (dx: number) => void
  /** The swipe ended after `dx` px; 0 when it was cancelled. */
  swipeEnd: (dx: number) => void
  close: () => void
}

/**
 * Binds the gestures to the stage.
 *
 * @returns A disposer that removes every listener
 */
export const bindGestures = (host: GestureHost): (() => void) => {
  const { stage, image, getView, setView, setDragging, close } = host
  const pointers = new Map<number, Point>()
  let drag: { start: Point; origin: Point } | undefined
  let pinch: { distance: number; zoom: number } | undefined
  let downTarget: EventTarget | null = null
  let hasMoved = false
  let swipeX: number | undefined
  let lastTapAt = 0

  const startDrag = (point: Point) => {
    drag = { start: point, origin: getView().pan }
  }

  const endSwipe = (isCommitted: boolean) => {
    if (swipeX !== undefined) host.swipeEnd(isCommitted ? swipeX : 0)
    swipeX = undefined
  }

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (pointers.size === 0) {
      hasMoved = false
      downTarget = event.target
    }
    stage.setPointerCapture(event.pointerId)
    const point = { x: event.clientX, y: event.clientY }
    pointers.set(event.pointerId, point)
    if (pointers.size === 2) {
      drag = undefined
      endSwipe(false)
      pinch = { distance: spread([...pointers.values()]), zoom: getView().zoom }
      return
    }
    startDrag(point)
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!pointers.has(event.pointerId)) return
    const point = { x: event.clientX, y: event.clientY }
    pointers.set(event.pointerId, point)
    if (pinch && pointers.size === 2) {
      hasMoved = true
      const distance = spread([...pointers.values()])
      setView({ zoom: pinchZoom(pinch.zoom, pinch.distance, distance) })
      return
    }
    if (!drag) return
    const dx = point.x - drag.start.x
    const dy = point.y - drag.start.y
    if (Math.hypot(dx, dy) > TAP_SLOP_PX) hasMoved = true
    if (!hasMoved) return
    if (getView().zoom <= MIN_ZOOM) {
      // A mostly vertical move is not a swipe, unless one already started.
      if (swipeX === undefined && Math.abs(dx) <= Math.abs(dy)) return
      swipeX = dx
      host.swipe(dx)
      return
    }
    setDragging(true)
    setView({ pan: { x: drag.origin.x + dx, y: drag.origin.y + dy } })
  }

  const onTap = (event: PointerEvent) => {
    if (downTarget !== image) {
      close()
      return
    }
    // Mouse double clicks arrive as `dblclick`; touch needs its own timer.
    if (event.pointerType === 'mouse') return
    const now = event.timeStamp
    if (now - lastTapAt < DOUBLE_TAP_MS) {
      lastTapAt = 0
      setView({ zoom: toggleZoom(getView().zoom) })
      return
    }
    lastTapAt = now
  }

  const onPointerEnd = (event: PointerEvent) => {
    if (!pointers.delete(event.pointerId)) return
    if (pointers.size < 2) pinch = undefined
    const [remaining] = pointers.values()
    if (remaining) startDrag(remaining)
    else drag = undefined
    setDragging(false)
    endSwipe(event.type === 'pointerup')
    const isTap = event.type === 'pointerup' && pointers.size === 0
    if (isTap && !hasMoved) onTap(event)
  }

  const onWheel = (event: WheelEvent) => {
    event.preventDefault()
    setView({ zoom: wheelZoom(getView().zoom, event.deltaY) })
  }

  // Pointer capture retargets `dblclick` to the stage: check the press target.
  const onDoubleClick = () => {
    if (downTarget !== image) return
    setView({ zoom: toggleZoom(getView().zoom) })
  }

  const listeners: [string, EventListener, AddEventListenerOptions?][] = [
    ['pointerdown', onPointerDown as EventListener],
    ['pointermove', onPointerMove as EventListener],
    ['pointerup', onPointerEnd as EventListener],
    ['pointercancel', onPointerEnd as EventListener],
    ['wheel', onWheel as EventListener, { passive: false }],
    ['dblclick', onDoubleClick as EventListener],
  ]
  for (const [type, listener, options] of listeners) {
    stage.addEventListener(type, listener, options)
  }
  return () => {
    for (const [type, listener] of listeners) {
      stage.removeEventListener(type, listener)
    }
  }
}
