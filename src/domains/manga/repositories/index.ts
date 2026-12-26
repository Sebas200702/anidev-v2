/**
 * Public exports for the printed-media (manga) domain repositories.
 *
 * @module domains/manga/repositories
 * @remarks Data access for the printed-media list and detail queries.
 */

export { mangaListRepository } from './manga-list/repository'
export { mangaDetailsRepository } from './manga-details/repository'
export { mangaCastRepository } from './manga-cast/repository'
export { mangaTaxonomyRepository } from './manga-taxonomy/repository'
export { mangaTitlesRepository } from './manga-titles/repository'
export { mangaChapterRepository } from './manga-chapter/repository'
export { mangaCatalogRepository } from './manga-catalog/repository'
export { mangaRelatedRepository } from './manga-related/repository'
export { mangaSequelRepository } from './manga-sequel/repository'
export * from './manga-chain'
