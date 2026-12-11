/**
 * Domain types for the featured-anime carousel.
 *
 * @module domains/anime/types/anime-carousel
 */
import type { z } from 'zod'
import type {
  carouselGenreSchema,
  carouselItemSchema,
} from '@anime/schemas/anime-carousel-schema'

/**
 * One featured-anime slide.
 *
 * @remarks
 * Inferred from {@link carouselItemSchema}. Produced by
 * {@link animeCarouselService.getCarousel}.
 */
export type CarouselItem = z.infer<typeof carouselItemSchema>

/** Genre chip attached to a {@link CarouselItem}. */
export type CarouselGenre = z.infer<typeof carouselGenreSchema>

/**
 * Inclusive broadcast-year range; without `to` it is open-ended.
 */
export interface CarouselYearWindow {
  from: number
  to?: number
}

/**
 * Theme of one carousel draw.
 *
 * @remarks
 * Both fields are optional so a draw can be relaxed step by step when its
 * pool is too small (drop the years, then the genre).
 *
 * @see {@link pickCarouselCriteria}
 */
export interface CarouselCriteria {
  genreId?: number
  years?: CarouselYearWindow
}

/**
 * What the slides of one render have in common, for the slide kicker.
 *
 * @remarks
 * Mirrors the **effective** {@link CarouselCriteria} (after any relaxing),
 * with the genre resolved to its display name. Empty when the draw fell
 * back to the plain popularity pool.
 */
export interface CarouselTheme {
  genre?: string
  years?: CarouselYearWindow
}

/** One carousel render: its theme plus the sampled slides. */
export interface Carousel {
  theme: CarouselTheme
  items: CarouselItem[]
}

/** Cached pool of one theme, tagged with the criteria that produced it. */
export interface CarouselPool {
  criteria: CarouselCriteria
  items: CarouselItem[]
}
