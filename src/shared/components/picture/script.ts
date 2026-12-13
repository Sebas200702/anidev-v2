/**
 * Client script of the shared {@link Picture}: settles every blur-up image
 * from one delegated listener instead of an inline handler per `<img>`.
 *
 * @module shared/components/picture/script
 * @remarks
 * `load` and `error` do not bubble, so the listeners run in the capture
 * phase on `document`; they survive `ClientRouter` swaps. Images that
 * finished before the script ran are settled by {@link settlePictures}.
 * Settling takes the blur layer and (once loaded) the hatch plate out of
 * the render tree (`visibility: hidden`), so loaded images cost no extra
 * paint. The plate also leaves as soon as the blur layer has loaded
 * (`is-blurred`): it sits under the blur, so its wipe and pen animations
 * would only repaint unseen. It comes back if the full image fails.
 */

/** Marks the full image of a Picture (the one this script settles). */
export const PICTURE_ATTRIBUTE = 'data-picture'

/** Figure attribute: collapse the whole figure when its image fails. */
export const HIDE_ON_ERROR_ATTRIBUTE = 'data-hide-on-error'

const BLUR_CLASS = 'js-placeholder'

const settle = (image: HTMLImageElement, failed: boolean) => {
  const blur = image.previousElementSibling
  if (blur?.classList.contains(BLUR_CLASS)) blur.classList.add('invisible')
  if (failed) {
    image.style.visibility = 'hidden'
    image.parentElement?.classList.remove('is-blurred')
    if (image.parentElement?.hasAttribute(HIDE_ON_ERROR_ATTRIBUTE)) {
      image.parentElement.hidden = true
    }
    return
  }
  image.parentElement?.classList.add('is-loaded')
}

const isPicture = (target: EventTarget | null): target is HTMLImageElement =>
  target instanceof HTMLImageElement && target.hasAttribute(PICTURE_ATTRIBUTE)

const isBlur = (target: EventTarget | null): target is HTMLImageElement =>
  target instanceof HTMLImageElement && target.classList.contains(BLUR_CLASS)

const onSettled = (event: Event) => {
  const { target } = event
  if (isPicture(target)) settle(target, event.type === 'error')
  else if (isBlur(target) && event.type === 'load') {
    target.parentElement?.classList.add('is-blurred')
  }
}

/** Settles the Pictures (and blur layers) already complete. */
export const settlePictures = () => {
  const blurs = document.querySelectorAll<HTMLImageElement>(`img.${BLUR_CLASS}`)
  for (const blur of blurs) {
    if (blur.complete && blur.naturalWidth > 0) {
      blur.parentElement?.classList.add('is-blurred')
    }
  }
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
