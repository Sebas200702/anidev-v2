/**
 * Client script of the shared {@link Picture}: settles every image from one
 * delegated listener instead of an inline handler per `<img>`.
 *
 * @module shared/components/picture/script
 * @remarks
 * `load` and `error` do not bubble, so the listeners run in the capture
 * phase on `document`; they survive `ClientRouter` swaps. Images that
 * finished before the script ran are settled by {@link settlePictures}.
 * Settling takes the hatch plate out of the render tree once the image has
 * loaded (`is-loaded`), so loaded images cost no extra paint. The plate stays
 * when the image fails.
 */

/** Marks the full image of a Picture (the one this script settles). */
export const PICTURE_ATTRIBUTE = 'data-picture'

/** Figure attribute: collapse the whole figure when its image fails. */
export const HIDE_ON_ERROR_ATTRIBUTE = 'data-hide-on-error'

const settle = (image: HTMLImageElement, failed: boolean) => {
  // A themed logo has a `<picture>` between the figure and the image.
  const figure = image.closest('figure')
  if (failed) {
    image.style.visibility = 'hidden'
    if (figure?.hasAttribute(HIDE_ON_ERROR_ATTRIBUTE)) {
      figure.hidden = true
    }
    return
  }
  figure?.classList.add('is-loaded')
}

const isPicture = (target: EventTarget | null): target is HTMLImageElement =>
  target instanceof HTMLImageElement && target.hasAttribute(PICTURE_ATTRIBUTE)

const onSettled = (event: Event) => {
  const { target } = event
  if (isPicture(target)) settle(target, event.type === 'error')
}

/** Settles the Pictures already complete. */
export const settlePictures = () => {
  const images = document.querySelectorAll<HTMLImageElement>(
    `img[${PICTURE_ATTRIBUTE}]`
  )
  for (const image of images) {
    if (image.complete) settle(image, image.naturalWidth === 0)
  }
}

let started = false

/** Starts the delegated listeners once and settles finished images. */
export const initPictures = () => {
  if (!started) {
    started = true
    document.addEventListener('load', onSettled, true)
    document.addEventListener('error', onSettled, true)
    document.addEventListener('astro:page-load', settlePictures)
  }
  settlePictures()
}
