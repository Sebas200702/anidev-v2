/**
 * Bootstrap fixtures for the anime domain's showcase entries.
 *
 * @module domains/anime/fixtures
 * @remarks
 * The showcase route falls back to these when a service yields no record.
 * Components never import them.
 *
 * @see {@link module:domains/anime/showcase/entries}
 */

export { animeCardFixture } from './anime-card'
export { animeDetailsFixture } from './anime-details'
export { animeEpisodesFixture } from './anime-episodes'
export { animeFullFixture } from './anime-full'
export { animeMediaFixture } from './anime-media'
export { animeCharactersFixture, animeStaffFixture } from './anime-people'
export { carouselItemFixture } from './carousel-item'
export { animeFeatureFixture } from './anime-feature'
export { animeLandingFixture } from './anime-landing'
export { animeRelatedFixture } from './anime-related'
export { animeWatchOrderFixture } from './anime-watch-order'
export { animeTimelineFixture } from './anime-timeline'
export * from './calendar'
