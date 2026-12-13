/**
 * Public exports for the printed-media detail repository.
 *
 * @module domains/manga/repositories/manga-details
 */

export {
  buildMangaDetailFilter,
  buildRelatedFilter,
  isAdultMangaCondition,
} from './filters'
export { mangaDetailsRepository } from './repository'
