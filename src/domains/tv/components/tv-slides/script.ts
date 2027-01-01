/**
 * Changes the slide of the TV home with left and right.
 *
 * @module domains/tv/components/tv-slides/script
 */
import { readTvKey } from '@tv/focus/keys'

const SLIDE = '[data-tv-slide]'

/** @returns A disposer */
export const bindTvSlides = (): (() => void) | undefined => {
  const root = document.querySelector<HTMLElement>('[data-tv-slides]')
  if (!root) return undefined
  const slides = [...root.querySelectorAll<HTMLElement>(SLIDE)]
  const dots = [...root.querySelectorAll<HTMLElement>('[data-tv-dot]')]

  const show = (at: number, edge: 'first' | 'last') => {
    for (const [index, slide] of slides.entries()) slide.hidden = index !== at
    for (const [index, dot] of dots.entries())
      dot.toggleAttribute('data-on', index === at)
    const links = [...slides[at].querySelectorAll<HTMLElement>('a[href]')]
    links.at(edge === 'first' ? 0 : -1)?.focus({ preventScroll: true })
    // Ready before it is asked for: a banner takes a while on a TV.
    const next = slides[(at + 1) % slides.length]
    for (const image of next.querySelectorAll('img')) image.loading = 'eager'
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const key = readTvKey(event)
    if (slides.length < 2 || (key !== 'left' && key !== 'right')) return
    const at = slides.findIndex(({ hidden }) => !hidden)
    const links = [...slides[at].querySelectorAll('a[href]')]
    const isEdge = document.activeElement === links.at(key === 'right' ? -1 : 0)
    if (!isEdge) return
    event.preventDefault()
    if (event.repeat) return
    const step = key === 'right' ? 1 : -1
    show(
      (at + step + slides.length) % slides.length,
      key === 'right' ? 'first' : 'last'
    )
  }

  root.addEventListener('keydown', onKeyDown)
  return () => root.removeEventListener('keydown', onKeyDown)
}
