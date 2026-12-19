/**
 * Holds back scroll-driven page reports while a saved page is being resumed.
 *
 * @module domains/player/components/MangaReader/use-resume-guard
 * @remarks
 * Lazy pages have no height until they load, so the resume scroll lands
 * short and the page visible meanwhile would overwrite the saved position.
 * Reports are held until the target page loads (it is then scrolled to
 * again), the viewer scrolls by hand, or a short timeout passes.
 */
import { type RefObject, useEffect, useRef } from 'react'
import type { MangaPage } from '@player/manga-sources'

/** Longest the guard holds reports when the target never loads. */
export const RESUME_SETTLE_MS = 2000

/** Ref that is `true` while scroll-driven reports must be ignored. */
export function useResumeGuard(
  rootRef: RefObject<HTMLElement | null>,
  pages: readonly MangaPage[],
  position: number
) {
  const isResuming = useRef(false)
  const start = useRef(position)
  start.current = position

  useEffect(() => {
    const root = rootRef.current
    const target = start.current
    isResuming.current = false
    if (!root || pages.length === 0 || target === 0) return
    isResuming.current = true
    const settle = () => {
      isResuming.current = false
    }
    const slot = () => root.querySelector(`[data-index="${target}"]`)
    const onLoad = (event: Event) => {
      if (!slot()?.contains(event.target as Node)) return
      slot()?.scrollIntoView({ block: 'start', inline: 'center' })
      settle()
    }
    const image = slot()?.querySelector('img')
    if (image?.complete && image.naturalWidth > 0) settle()
    root.addEventListener('load', onLoad, true)
    root.addEventListener('wheel', settle, { once: true })
    root.addEventListener('touchstart', settle, { once: true })
    const timer = setTimeout(settle, RESUME_SETTLE_MS)
    return () => {
      clearTimeout(timer)
      root.removeEventListener('load', onLoad, true)
      root.removeEventListener('wheel', settle)
      root.removeEventListener('touchstart', settle)
    }
  }, [rootRef, pages])

  return isResuming
}
