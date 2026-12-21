/**
 * Client helper for scripts that swap the image of a Picture.
 *
 * @module shared/components/picture/client
 * @remarks
 * No server imports: safe in any client script. Swapping `img.src` directly
 * leaves the previous image's `is-loaded` / error state on the figure, so a
 * failed image would stay hidden and a loaded one would keep its plate off.
 */
import {
  FRESH_CLASS,
  HIDE_ON_ERROR_ATTRIBUTE,
  PICTURE_ATTRIBUTE,
} from './script'

/** Options of {@link setPictureSource}. */
export interface SetPictureSourceOptions {
  /** `srcset` of the new image; omitted clears it (and the `<source>`s). */
  srcset?: string
}

const findImage = (target: HTMLElement): HTMLImageElement | null =>
  target instanceof HTMLImageElement
    ? target
    : target.querySelector<HTMLImageElement>(`img[${PICTURE_ATTRIBUTE}]`)

/**
 * Points a Picture at a new image and resets its loading state.
 *
 * @param target - The Picture's `<figure>`, or its `<img>`
 * @param url - New `src`
 * @param options - New `srcset` for the image
 * @example
 * ```typescript
 * setPictureSource(card.querySelector('figure'), view.imageUrl)
 * ```
 */
export const setPictureSource = (
  target: HTMLElement,
  url: string,
  options: SetPictureSourceOptions = {}
): void => {
  const image = findImage(target)
  if (!image) return
  const figure = image.closest('figure')
  figure?.classList.remove('is-loaded', FRESH_CLASS)
  if (figure?.hasAttribute(HIDE_ON_ERROR_ATTRIBUTE)) figure.hidden = false
  image.style.visibility = ''
  for (const source of figure?.querySelectorAll('source') ?? []) {
    source.removeAttribute('srcset')
  }
  if (options.srcset) image.srcset = options.srcset
  else {
    image.removeAttribute('srcset')
    image.removeAttribute('sizes')
  }
  image.src = url
}
