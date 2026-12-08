/**
 * Client fallback for the detail-page hero logo.
 *
 * @module domains/anime/components/anime-hero/logo
 * @remarks
 * The server renders the logo only when the gallery has a `clearlogo`, but the
 * file can still fail (upstream 404, proxy error). A broken logo flips its
 * title block to `data-has-logo="false"`, which restyles the `h1` as the
 * display title — the same state an anime without a logo renders.
 */

const LOGO_SELECTOR = '[data-hero-logo]'
const TITLE_SELECTOR = '[data-hero-title]'

/**
 * Whether an image finished loading without any pixels (a failed request).
 *
 * @param image - The image's load state
 */
export const isBrokenImage = ({
  complete,
  naturalWidth,
}: Pick<HTMLImageElement, 'complete' | 'naturalWidth'>): boolean =>
  complete && naturalWidth === 0

const showTitleInstead = (logo: HTMLImageElement) => {
  logo
    .closest<HTMLElement>(TITLE_SELECTOR)
    ?.setAttribute('data-has-logo', 'false')
}

/**
 * Falls back to the display title for every hero logo that failed or fails.
 *
 * @remarks
 * Checks images that already errored before this script ran, and listens for
 * the error of those still loading.
 */
export const initHeroLogo = (): void => {
  document.querySelectorAll<HTMLImageElement>(LOGO_SELECTOR).forEach((logo) => {
    if (isBrokenImage(logo)) {
      showTitleInstead(logo)
      return
    }
    logo.addEventListener('error', () => showTitleInstead(logo), { once: true })
  })
}
