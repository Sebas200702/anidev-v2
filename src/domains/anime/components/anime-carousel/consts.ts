/**
 * DOM ids, data hooks, element getters and timing for the anime carousel.
 *
 * @module domains/anime/components/anime-carousel/consts
 * @remarks
 * Shared by the Astro markup (ids) and the client script (getters), so both
 * sides agree on one contract.
 */

export const CAROUSEL_ID = 'shared-carousel'
export const PREV_ID = `${CAROUSEL_ID}-prev`
export const NEXT_ID = `${CAROUSEL_ID}-next`
export const PAUSE_ID = `${CAROUSEL_ID}-pause`

export const getRoot = () => document.getElementById(CAROUSEL_ID)

export const getTabs = () =>
  document.querySelectorAll<HTMLElement>('[data-carousel-tab]')

export const getSlides = () =>
  document.querySelectorAll<HTMLElement>('[data-carousel-slide]')

export const getUpNext = () =>
  document.querySelector<HTMLElement>('[data-carousel-up-next]')

export const getPrevButton = () => document.getElementById(PREV_ID)

export const getNextButton = () => document.getElementById(NEXT_ID)

export const getPauseButton = () => document.getElementById(PAUSE_ID)

/**
 * Time each slide stays up. The tab progress bar reads the same value through
 * the `--carousel-interval` custom property, so bar and timer stay in step.
 */
export const AUTOPLAY_INTERVAL_MS = 6000

/** Horizontal travel (px) a touch must cover to count as a swipe. */
export const SWIPE_THRESHOLD_PX = 40

/**
 * `<img sizes>` of the slide artwork, shared with the home page's `<head>`
 * preload so the browser preloads the very candidate the slide picks.
 */
export const CAROUSEL_BANNER_SIZES = '100vw'

/** Clear logo widths: `w-64` / `sm:w-80` / `md:w-110`. */
export const CAROUSEL_LOGO_SIZES =
  '(min-width: 768px) 440px, (min-width: 640px) 320px, 256px'

/** Clear logo candidates (fanart.tv logos are 800px wide). */
export const CAROUSEL_LOGO_WIDTHS = [320, 480, 640, 960] as const

/** Genre tags a slide shows at most, so they never push the hero copy. */
export const MAX_HERO_GENRES = 4
