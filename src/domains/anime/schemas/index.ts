/**
 * Public exports for anime domain Zod schemas.
 *
 * @module domains/anime/schemas
 * @remarks
 * Request schemas (params/query) and response DTO validators. Types in
 * `domains/anime/types` are inferred from these schemas where applicable.
 */

export { animeCardSchema } from './anime-card-schema'
export {
  voiceActorSchema,
  animeCharacterSchema,
  getAnimeCharacterSchema,
  animeCharacterResponseSchema,
} from './anime-character-schema'
export {
  animeDetailsSchema,
  getAnimeDetailsSchema,
  animeDetailsResponseSchema,
} from './anime-details-schema'
export {
  animeMediaSchema,
  animeRelationsSchema,
  animeTitleSchema,
  animeGenreSchema,
  animeMusicSchema,
  animeExternalIdsSchema,
  animeFullDetailsSchema,
  animeFullDetailsResponseSchema,
  getAnimeFullSchema,
} from './anime-full-schema'
export {
  animeFiltersParamsSchema,
  animeFiltersSchema,
  animeListRequestSchema,
  animeListResponseSchema,
} from './anime-list-schema'
export {
  personSchema,
  animeStaffSchema,
  getAnimeStaffSchema,
  animeStaffResponseSchema,
} from './anime-staff-schema'
export {
  carouselGenreSchema,
  carouselItemSchema,
  getAnimeCarouselSchema,
  animeCarouselResponseSchema,
} from './anime-carousel-schema'
export {
  animeEpisodeItemSchema,
  animeEpisodeDetailSchema,
  getAnimeEpisodesSchema,
  getAnimeEpisodeSchema,
  animeEpisodesResponseSchema,
  animeEpisodeResponseSchema,
} from './anime-episode-schema'
export {
  animeMediaItemSchema,
  getAnimeMediaListSchema,
  getAnimeMediaItemSchema,
  animeMediaListResponseSchema,
  animeMediaItemResponseSchema,
} from './anime-media-schema'
export {
  animeMusicItemSchema,
  getAnimeMusicListSchema,
  getAnimeMusicItemSchema,
  animeMusicListResponseSchema,
  animeMusicItemResponseSchema,
} from './anime-music-schema'
export * from './skip-times-schema'
