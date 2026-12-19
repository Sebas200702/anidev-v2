/**
 * Client controller for the anime carousel.
 *
 * @module domains/anime/components/anime-carousel/script
 * @remarks
 * Slides are all rendered server-side; this swaps their visibility, keeps the
 * rail (tabs, done marks, counter) in sync, autoplays with a pausable timer
 * (the pause button and {@link bindPauseSources} hold it; never under
 * `prefers-reduced-motion`) and turns touch swipes into prev/next.
 */
import { createAutoplay } from './autoplay'
import { bindPauseSources } from './pause-sources'
import {
  AUTOPLAY_INTERVAL_MS,
  getCounter,
  getNextButton,
  getPauseButton,
  getPrevButton,
  getRoot,
  getSlides,
  getTabs,
  SWIPE_THRESHOLD_PX,
} from './consts'
import type { CarouselControls } from './types'
import { isMotionReduced } from '@utils/reduced-motion'

const pad = (value: number) => String(value).padStart(2, '0')

/**
 * Wires the carousel currently in the DOM.
 *
 * @returns Controls to drive or dispose it, or `undefined` when no carousel is
 * mounted on the page
 *
 * @example
 * ```typescript
 * let controls = initCarousel()
 * document.addEventListener('astro:page-load', () => {
 *   controls?.destroy()
 *   controls = initCarousel()
 * })
 * ```
 */
export const initCarousel = (): CarouselControls | undefined => {
  const root = getRoot()
  const slides = getSlides()
  const total = Number(root?.dataset.total)
  if (!root || !total || slides.length === 0) return

  const tabs = getTabs()
  const counter = getCounter()
  const pauseButton = getPauseButton()
  const canAutoplay = total > 1 && !isMotionReduced()
  let current = 0
  let isUserPaused = false
  let touchStartX: number | undefined

  const autoplay = createAutoplay(
    () => goToSlide(current + 1),
    AUTOPLAY_INTERVAL_MS,
    (isPaused) => {
      root.dataset.paused = String(isPaused)
    }
  )

  /** Starts loading the images of the slide that will show next. */
  const warmSlide = (index: number) => {
    const slide = slides[((index % total) + total) % total]
    const lazy = slide?.querySelectorAll?.<HTMLImageElement>(
      'img[loading="lazy"]'
    )
    for (const img of lazy ?? []) {
      img.loading = 'eager'
      img.fetchPriority = 'auto'
    }
  }

  const render = () => {
    warmSlide(current)
    warmSlide(current + 1)
    slides.forEach((slide, index) => {
      const isActive = index === current
      slide.style.opacity = isActive ? '1' : '0'
      slide.style.zIndex = isActive ? '10' : '0'
      slide.style.pointerEvents = isActive ? 'auto' : 'none'
      slide.setAttribute('aria-hidden', String(!isActive))
      slide.toggleAttribute('inert', !isActive)
    })
    tabs.forEach((tab, index) => {
      tab.setAttribute('aria-selected', String(index === current))
      tab.toggleAttribute('data-done', index < current)
    })
    if (counter) counter.textContent = `${pad(current + 1)} / ${pad(total)}`
  }

  function goToSlide(index: number) {
    current = ((index % total) + total) % total
    render()
    if (canAutoplay) autoplay.restart()
  }

  const nextSlide = () => goToSlide(current + 1)
  const prevSlide = () => goToSlide(current - 1)
  const tabHandlers = Array.from(tabs).map((_, index) => () => goToSlide(index))

  const onPause = () => {
    isUserPaused = !isUserPaused
    pauseButton?.setAttribute('aria-pressed', String(isUserPaused))
    if (isUserPaused) autoplay.hold('user')
    else autoplay.release('user')
  }
  const onPointerDown = (event: PointerEvent) => {
    touchStartX = event.pointerType === 'mouse' ? undefined : event.clientX
  }
  const onPointerUp = (event: PointerEvent) => {
    if (touchStartX === undefined) return
    const travel = event.clientX - touchStartX
    touchStartX = undefined
    if (Math.abs(travel) <= SWIPE_THRESHOLD_PX) return
    if (travel < 0) nextSlide()
    else prevSlide()
  }

  const rootListeners = [
    ['pointerdown', onPointerDown],
    ['pointerup', onPointerUp],
  ] as const

  for (const [type, handler] of rootListeners) {
    root.addEventListener(type, handler as EventListener)
  }
  getNextButton()?.addEventListener('click', nextSlide)
  getPrevButton()?.addEventListener('click', prevSlide)
  pauseButton?.addEventListener('click', onPause)
  for (const [index, tab] of tabs.entries()) {
    tab.addEventListener('click', tabHandlers[index])
  }
  const unbindPauseSources = bindPauseSources(root, autoplay)
  root.dataset.autoplay = canAutoplay ? 'on' : 'off'
  goToSlide(0)
  const destroy = () => {
    autoplay.stop()
    unbindPauseSources()
    for (const [type, handler] of rootListeners) {
      root.removeEventListener(type, handler as EventListener)
    }
    getNextButton()?.removeEventListener('click', nextSlide)
    getPrevButton()?.removeEventListener('click', prevSlide)
    pauseButton?.removeEventListener('click', onPause)
    for (const [index, tab] of tabs.entries()) {
      tab.removeEventListener('click', tabHandlers[index])
    }
  }

  const isMounted = () => root.isConnected
  return { goToSlide, nextSlide, prevSlide, destroy, isMounted }
}
