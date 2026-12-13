/**
 * Keeps the active lyric line centred, unless the viewer is scrolling.
 *
 * @module domains/player/components/LyricsStage/use-autoscroll
 * @remarks
 * A manual wheel or touch scroll pauses the following for 3 seconds.
 */
import { type RefObject, useEffect, useRef } from 'react'

const PAUSE_MS = 3000

/** Scrolls `containerRef` to the `[data-active]` line whenever it changes. */
export const useAutoscroll = (
  containerRef: RefObject<HTMLElement | null>,
  activeIndex: number
) => {
  const pausedUntil = useRef(0)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const pause = () => {
      pausedUntil.current = Date.now() + PAUSE_MS
    }
    container.addEventListener('wheel', pause, { passive: true })
    container.addEventListener('touchmove', pause, { passive: true })
    return () => {
      container.removeEventListener('wheel', pause)
      container.removeEventListener('touchmove', pause)
    }
  }, [containerRef])

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the active line changes
  useEffect(() => {
    const container = containerRef.current
    const line = container?.querySelector<HTMLElement>('[data-active="true"]')
    if (!container || !line || Date.now() < pausedUntil.current) return
    const isReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    container.scrollTo({
      top: line.offsetTop - container.clientHeight / 2 + line.clientHeight / 2,
      behavior: isReduced ? 'auto' : 'smooth',
    })
  }, [containerRef, activeIndex])
}
