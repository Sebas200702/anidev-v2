/**
 * Public exports for anime domain mappers.
 *
 * @module domains/anime/mappers
 * @remarks
 * Pure functions from Drizzle rows / join data to API DTOs. No I/O.
 * Each mapper is a self-contained unit folder (logic + types [+ helpers]).
 */

export { mapAnimeCard, mapAnimeListToCards } from './anime-card'
export { mapCarouselItem, pickBestAsset } from './anime-carousel'
export { mapAnimeFeature } from './anime-feature'
export { mapAnimeCharacters } from './anime-character'
export { mapExternalIds } from './anime-external'
export { mapAnimeFilters } from './anime-filters'
export {
  type RelationGroup,
  mapAnimeToFullDetails,
  buildAnimeTitles,
  groupAnimeRelations,
} from './anime-full'
export { mapAnimeDetails } from './anime'
export { mapMusicListToAnimeMusic } from './anime-music'
export { mapAnimeMusicItems } from './anime-music-item'
export { mapAnimeEpisodeDetail, mapAnimeEpisodeItems } from './anime-episode'
export { mapEpisodeToMediaItem } from './episode-media-item'
export { mapAnimeMediaItems } from './anime-media'
export { mapAnimeStaff } from './anime-staff'
export { getPremieredLabel, mapWatchOrderEntries } from './anime-watch-order'
export { mapTimelineBranches, TIMELINE_MAX_BRANCHES } from './anime-timeline'
