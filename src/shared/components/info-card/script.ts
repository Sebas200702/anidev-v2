/**
 * Client wiring of the information cards of a page.
 *
 * @module shared/components/info-card/script
 */
import { syncScroller } from './scroll'

const setup = (scroller: HTMLElement) => {
  const box = scroller.parentElement
  if (!box || scroller.dataset.bound) return
  scroller.dataset.bound = ''
  const sync = () => syncScroller(box, scroller)
  const observer = new ResizeObserver(sync)
  observer.observe(scroller)
  for (const child of scroller.children) observer.observe(child)
  scroller.addEventListener('scroll', sync, { passive: true })
  for (const logo of scroller.querySelectorAll<HTMLImageElement>(
    'img[data-info-logo]'
  )) {
    const reveal = () => {
      if (logo.naturalWidth > 0)
        logo.closest('.info-art')?.setAttribute('data-loaded', '')
      else logo.remove()
    }
    if (logo.complete) reveal()
    else {
      logo.addEventListener('load', reveal, { once: true })
      logo.addEventListener('error', () => logo.remove(), { once: true })
    }
  }
  sync()
}

document.addEventListener('astro:page-load', () => {
  for (const scroller of document.querySelectorAll<HTMLElement>(
    '[data-info-scroll]'
  )) {
    setup(scroller)
  }
})
