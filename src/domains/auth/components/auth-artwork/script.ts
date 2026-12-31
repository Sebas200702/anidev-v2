/**
 * Client controller of `AuthArtwork`.
 *
 * @module domains/auth/components/auth-artwork/script
 * @remarks
 * Besides its pause button, the rotation waits while the page is hidden,
 * while the card is hovered or focused, and while someone is typing in the
 * form: nothing should move beside a half-written password.
 */
import { clientText } from '@shared/i18n/translate/client'
import { createAutoplay } from '@anime/components/anime-carousel/autoplay'
import { bindPauseSources } from '@anime/components/anime-carousel/pause-sources'
import { ROTATION_MS } from './constants'
import { setPictureSource } from '@components/picture/client'
import { isMotionReduced } from '@utils/reduced-motion'

/** Starts the download of an image that did not load with the page. */
const loadSlide = (image: HTMLImageElement | undefined) => {
  if (!image?.dataset.src) return
  setPictureSource(image, image.dataset.src, {
    srcset: image.dataset.srcset,
  })
  delete image.dataset.src
}

/**
 * Wires the artwork on the page.
 *
 * @returns A disposer, or `undefined` when there is nothing to rotate
 */
export const initAuthArtwork = (): (() => void) | undefined => {
  const root = document.querySelector<HTMLElement>('[data-auth-artwork]')
  const slides = [
    ...(root?.querySelectorAll<HTMLImageElement>('[data-artwork-slide]') ?? []),
  ]
  if (!root || slides.length < 2) return
  const cards = [...root.querySelectorAll<HTMLElement>('[data-artwork-card]')]
  const marks = [...root.querySelectorAll<HTMLElement>('[data-artwork-mark]')]
  const pause = root.querySelector('[data-artwork-pause]')
  const form = document.querySelector('[data-auth-form]')
  const controller = new AbortController()
  const { signal } = controller
  let current = Math.max(
    slides.findIndex(({ dataset }) => dataset.state === 'active'),
    0
  )
  let isUserPaused = isMotionReduced()

  const slideState = (position: number, next: number, previous: number) => {
    if (position === next) return 'active'
    return position === previous ? 'previous' : 'idle'
  }
  const at = (index: number) => (index + slides.length) % slides.length
  const show = (index: number) => {
    const next = at(index)
    loadSlide(slides[next])
    for (const [position, slide] of slides.entries()) {
      slide.dataset.state = slideState(position, next, current)
      cards[position]?.toggleAttribute('hidden', position !== next)
      if (marks[position]) {
        marks[position].dataset.active = String(position === next)
      }
    }
    current = next
    loadSlide(slides[at(next + 1)])
    autoplay.restart()
  }
  const autoplay = createAutoplay(
    () => show(current + 1),
    ROTATION_MS,
    () => {}
  )

  const renderPause = () => {
    root.dataset.paused = String(isUserPaused)
    pause?.setAttribute(
      'aria-label',
      isUserPaused
        ? clientText('Play artwork rotation')
        : clientText('Pause artwork rotation')
    )
    if (isUserPaused) autoplay.hold('user')
    else autoplay.release('user')
  }

  const on = (target: Element | null, type: string, handler: () => void) =>
    target?.addEventListener(type, handler, { signal })
  on(pause, 'click', () => {
    isUserPaused = !isUserPaused
    renderPause()
  })
  on(root.querySelector('[data-artwork-next]'), 'click', () =>
    show(current + 1)
  )
  on(root.querySelector('[data-artwork-prev]'), 'click', () =>
    show(current - 1)
  )
  on(form, 'focusin', () => autoplay.hold('focus'))
  on(form, 'focusout', () => autoplay.release('focus'))
  const unbind = bindPauseSources(root, autoplay)
  renderPause()
  loadSlide(slides[at(current + 1)])
  autoplay.restart()

  return () => {
    controller.abort()
    unbind()
    autoplay.stop()
  }
}
