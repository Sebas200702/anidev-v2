/**
 * Keeps the active lyric line centred, unless the viewer is scrolling.
 *
 * @module domains/player/components/LyricsStage/use-autoscroll
 * @remarks
 * A manual wheel or touch scroll pauses the following for 3 seconds.
 */
import { type RefObject, useEffect, useRef } from 'react'
import { isMotionReduced } from '@utils/reduced-motion'

const PAUSE_MS = 3000

/** Scrolls `containerRef` to the `[data-active]` line whenever it changes. */
export const useAutoscroll = (
  containerRef: RefObject<HTMLElement | null>,
  activeIndex: number
) => {
  const pausedUntil = useRef(0)
  const previous = useRef(-1)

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

  useEffect(() => {
    const container = containerRef.current
    const line = container?.querySelector<HTMLElement>('[data-active="true"]')
    const step = activeIndex - previous.current
    previous.current = activeIndex
    if (!container || !line || Date.now() < pausedUntil.current) return
    // Only the next line glides: a seek lands on its line without scrolling
    // through the ones in between.
    const isGlide = step === 1
    const isReduced = isMotionReduced()
    container.scrollTo({
      top: line.offsetTop - container.clientHeight / 2 + line.clientHeight / 2,
      behavior: isReduced || !isGlide ? 'auto' : 'smooth',
    })
  }, [containerRef, activeIndex])
}
