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
 * when the image fails. An image that finishes through a `load` event also
 * gets `is-fresh`, which plays the CSS blur-in (the image itself starts
 * blurred and sharpens; no extra request). Without JS the class never lands,
 * so nothing is ever left blurred.
 */

/** Marks the full image of a Picture (the one this script settles). */
export const PICTURE_ATTRIBUTE = 'data-picture'

/** Figure attribute: collapse the whole figure when its image fails. */
export const HIDE_ON_ERROR_ATTRIBUTE = 'data-hide-on-error'

/** Figure class: the image finished loading just now, so it sharpens in. */
export const FRESH_CLASS = 'is-fresh'

/**
 * The blur-in is only for images that arrive visibly: cached or already
 * complete ones (settled by {@link settlePictures}) never blur, and neither do
 * high-priority (LCP) images, title logos or images marked `data-no-blur`
 * (their own transform or animation would clash with it).
 */
const blursIn = (image: HTMLImageElement) =>
  image.getAttribute('fetchpriority') !== 'high' &&
  !('titleLogo' in image.dataset) &&
  !('noBlur' in image.dataset)

const settle = (image: HTMLImageElement, failed: boolean, fresh = false) => {
  // A themed logo has a `<picture>` between the figure and the image.
  const figure = image.closest('figure')
  if (failed) {
    image.style.visibility = 'hidden'
    if (figure?.hasAttribute(HIDE_ON_ERROR_ATTRIBUTE)) {
      figure.hidden = true
    }
    return
  }
  // A retry (or a swapped source) that works after a failure shows again.
  image.style.visibility = ''
  figure?.classList.add('is-loaded')
  if (fresh && blursIn(image)) figure?.classList.add(FRESH_CLASS)
}

const isPicture = (target: EventTarget | null): target is HTMLImageElement =>
  target instanceof HTMLImageElement && target.hasAttribute(PICTURE_ATTRIBUTE)

const onSettled = (event: Event) => {
  const { target } = event
  if (isPicture(target))
    settle(target, event.type === 'error', event.type === 'load')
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
