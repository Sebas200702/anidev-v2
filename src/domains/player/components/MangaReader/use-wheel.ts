/**
 * Non-passive wheel listener (React registers its own as passive).
 *
 * @module domains/player/components/MangaReader/use-wheel
 */
import { type RefObject, useEffect } from 'react'

/** Calls `handler` on wheel events of `ref`; it may `preventDefault`. */
export const useWheel = (
  ref: RefObject<HTMLElement | null>,
  handler: (event: WheelEvent, rect: DOMRect) => void
): void => {
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const listener = (event: WheelEvent) =>
      handler(event, element.getBoundingClientRect())
    element.addEventListener('wheel', listener, { passive: false })
    return () => element.removeEventListener('wheel', listener)
  })
}
