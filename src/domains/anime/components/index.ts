/**
 * Public exports for anime domain UI components.
 *
 * @module domains/anime/components
 * @remarks
 * Astro components for rendering anime pages. Data is supplied by domain
 * services in page routes, not fetched inside components.
 *
 * @see {@link animeService}
 */

export { default as AnimeCard } from './anime-card/anime-card.astro'
export { default as AnimeCarousel } from './anime-carousel/anime-carousel.astro'
export { default as AnimeDetails } from './anime-details/anime-details.astro'
export { default as AnimeWatchOrder } from './anime-watch-order/anime-watch-order.astro'
export { default as AnimeTimeline } from './anime-timeline/anime-timeline.astro'
export { default as AnimeTimelineSummary } from './anime-timeline-summary/anime-timeline-summary.astro'
