/**
 * Public exports for the printed-media (manga) domain mappers.
 *
 * @module domains/manga/mappers
 */

export { mapMangaCard, mapMangaDetails } from './manga'
export type { MapMangaDetailsInput } from './manga'
export { mapMangaCast } from './manga-cast'
export type { MangaCastRow, MangaVoiceActorInput } from './manga-cast'
export { mapMangaToFullDetails } from './manga-full'
export type { MapMangaFullInput } from './manga-full'
export { mapMangaCharacters, mapMangaStaff } from './manga-page'
export { mapMangaGallery } from './manga-gallery'
export type { MangaGalleryItem } from './manga-gallery'
export { classifyMangaRelations } from './manga-related'
export type { MangaRelatedWork } from './manga-related'
export * from './manga-adaptation'
export * from './reading-order'
