/**
 * DOM twin of the shared `Picture.astro` for the quick-search modal, which
 * builds its rows and preview in the browser.
 *
 * @module domains/search/components/quick-search/dom/picture
 * @remarks
 * Same blur-up as `Picture`: a tiny low-quality copy (`?w=16&q=1` from
 * `/media`) sits blurred under the image and fades out once it loads.
 * Images off `/media` have no tiny copy and render plain.
 */
import { toLqipUrl, toSizedMediaUrl } from '@utils/media-variant'
import { make } from './elements'

/**
 * Wraps the image in a `relative overflow-hidden` span carrying
 * `className` (size, border, radius, position), the image filling it.
 *
 * @param width - Pixels the slot draws; `/media` resizes to it (2× for
 * sharp screens is the caller's call). Omit to keep the URL as is.
 * @param hasPlaceholder - `false` for a layer stacked over an image that
 * is already on screen (the preview's large hero).
 * @param hideOnError - Hides the whole frame when the image fails, like
 * `Picture`'s option, so what is under or after it shows.
 */
export const makePicture = (
  src: string,
  className: string,
  width?: number,
  hasPlaceholder = true,
  hideOnError = false
): HTMLElement => {
  // Positioned slots (the preview hero) keep their own `absolute`.
  const position = /\b(absolute|fixed)\b/.test(className) ? '' : 'relative '
  const frame = make('span', `${position}block overflow-hidden ${className}`)
  const lqip = toLqipUrl(src)
  const placeholder =
    !hasPlaceholder || lqip === src
      ? null
      : make(
          'img',
          'pointer-events-none absolute inset-0 size-full scale-110 object-cover blur-md transition-opacity duration-300'
        )
  if (placeholder) {
    placeholder.setAttribute('src', lqip)
    placeholder.setAttribute('alt', '')
    placeholder.setAttribute('aria-hidden', 'true')
    frame.append(placeholder)
  }
  const image = make('img', 'relative size-full object-cover')
  // Listener first: a cached image can fire `load` as soon as `src` is set.
  image.addEventListener('load', () => placeholder?.classList.add('opacity-0'))
  if (hideOnError) {
    image.addEventListener('error', () => {
      frame.hidden = true
    })
  }
  image.setAttribute('alt', '')
  image.setAttribute('loading', 'lazy')
  image.setAttribute('decoding', 'async')
  image.setAttribute('src', width ? toSizedMediaUrl(src, width) : src)
  frame.append(image)
  return frame
}
