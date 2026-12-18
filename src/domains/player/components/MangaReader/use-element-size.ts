/**
 * Tracks an element's size with a `ResizeObserver`.
 *
 * @module domains/player/components/MangaReader/use-element-size
 */
import type { Size } from '@player/utils/manga-zoom'
import { type RefObject, useEffect, useState } from 'react'
import { isMotionReduced } from '@utils/reduced-motion'

/** Current content-box size of `ref` (zero until measured). */
export const useElementSize = (ref: RefObject<HTMLElement | null>): Size => {
  const [size, setSize] = useState<Size>({ width: 0, height: 0 })
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const { width, height } = entry.contentRect
      setSize({ width, height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  return size
}

/** Whether the system asks for reduced motion. */
export const useReducedMotion = (): boolean => {
  const [isReduced, setIsReduced] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    setIsReduced(isMotionReduced())
    const onChange = () => setIsReduced(isMotionReduced())
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])
  return isReduced
}
