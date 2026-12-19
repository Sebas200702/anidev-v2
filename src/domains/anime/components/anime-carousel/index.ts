/**
 * Public exports for the anime carousel component group.
 *
 * @module domains/anime/components/anime-carousel
 *
 * @see {@link AnimeCarousel} — featured-anime hero carousel
 * @see {@link initCarousel} — its client controller
 */

export { default as AnimeCarousel } from './anime-carousel.astro'
export {
  CAROUSEL_BANNER_SIZES,
  CAROUSEL_LOGO_SIZES,
  CAROUSEL_LOGO_WIDTHS,
} from './consts'
export { default as HeroPreload } from './hero-preload.astro'
export { initCarousel } from './script'
export type { CarouselControls } from './types'
