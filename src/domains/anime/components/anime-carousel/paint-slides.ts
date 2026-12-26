/**
 * Paints the active slide, its rail tabs and the "Next" preview.
 *
 * @module domains/anime/components/anime-carousel/paint-slides
 */

/** Starts loading the images of the slide that will show next. */
const warmSlide = (
  slides: NodeListOf<HTMLElement>,
  total: number,
  index: number
) => {
  const slide = slides[((index % total) + total) % total]
  const lazy = slide?.querySelectorAll?.<HTMLImageElement>(
    'img[loading="lazy"]'
  )
  for (const img of lazy ?? []) {
    img.loading = 'eager'
    img.fetchPriority = 'auto'
  }
}

/** State the carousel paints. */
export interface SlideState {
  slides: NodeListOf<HTMLElement>
  tabs: NodeListOf<HTMLElement>
  upNext: HTMLElement | null | undefined
  current: number
  total: number
}

/** Shows slide `current`, hides the rest and syncs the rail. */
export const paintSlides = ({
  slides,
  tabs,
  upNext,
  current,
  total,
}: SlideState): void => {
  warmSlide(slides, total, current)
  warmSlide(slides, total, current + 1)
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
  if (upNext) {
    const title =
      slides[(current + 1) % total]?.querySelector('[data-title-text]')
    upNext.textContent = title?.textContent?.trim() ?? ''
  }
}
