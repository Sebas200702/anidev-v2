/**
 * Public exports for the printed-media (manga) domain caches.
 *
 * @module domains/manga/cache
 */

export { mangaListCache, mangaListItemsCache } from './manga-list/cache'
export type { MangaListCacheValue } from './manga-list/cache'
export {
  mangaDetailCache,
  mangaFullCache,
  mangaRelatedCache,
} from './manga-detail/cache'
export type { MangaRelatedSection } from './manga-detail/cache-types'
