/**
 * Wheel forwarding from the fixed player layer to the page scroller.
 *
 * @module domains/player/components/MediaShell/wheel-forward
 * @remarks
 * The layer is `position: fixed` and lives outside `#app`, the element that
 * scrolls the document, so a wheel over a docked player never reaches it:
 * the page would not scroll while the pointer is over the video or the
 * manga reader. The layer forwards every wheel the player did not use —
 * not one that a scroll box under the pointer (the lyrics) can still take
 * in its direction; at that box's end the wheel goes on to the page.
 */
import { useEffect } from 'react'

/** Element that scrolls the document (`#app` in the base layout). */
export const PAGE_SCROLLER_ID = 'app'

/** Pixels per line of a line-mode wheel (`deltaMode` 1, Firefox). */
const LINE_PX = 16

/** Scrolls `scroller` by a wheel nobody handled (no Ctrl zoom). */
export const forwardWheel = (
  event: WheelEvent,
  scroller: Pick<HTMLElement, 'scrollBy'>
): void => {
  if (event.defaultPrevented || event.ctrlKey) return
  const top = event.deltaMode === 1 ? event.deltaY * LINE_PX : event.deltaY
  scroller.scrollBy({ left: 0, top })
}

const SCROLLABLE = /^(auto|scroll)$/

/** An element between `target` and `layer` can still scroll by `deltaY`. */
export const canScrollWithin = (
  target: EventTarget | null,
  layer: Element,
  deltaY: number
): boolean => {
  let node = target instanceof Element ? target : null
  while (node && node !== layer) {
    if (
      node instanceof HTMLElement &&
      SCROLLABLE.test(getComputedStyle(node).overflowY) &&
      node.scrollHeight > node.clientHeight
    ) {
      const room =
        deltaY < 0
          ? node.scrollTop
          : node.scrollHeight - node.clientHeight - node.scrollTop
      if (room > 1) return true
    }
    node = node.parentElement
  }
  return false
}

/** Forwards the layer's unhandled wheels to the page scroller. */
export const useWheelForward = (
  layerRef: React.RefObject<HTMLElement | null>
): void => {
  useEffect(() => {
    const layer = layerRef.current
    if (!layer) return
    // Bubble phase: the reader's own listener has already run (and may have
    // called `preventDefault`) by the time the event reaches the layer.
    const listener = (event: WheelEvent) => {
      if (document.fullscreenElement) return
      if (canScrollWithin(event.target, layer, event.deltaY)) return
      const scroller = document.getElementById(PAGE_SCROLLER_ID)
      if (scroller) forwardWheel(event, scroller)
    }
    layer.addEventListener('wheel', listener, { passive: true })
    return () => layer.removeEventListener('wheel', listener)
  }, [layerRef])
}
