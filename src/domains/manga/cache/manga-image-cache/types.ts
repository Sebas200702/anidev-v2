/**
 * Types of the manga image cache.
 *
 * @module domains/manga/cache/manga-image-cache/types
 */

/** One cached page image. */
export interface CachedMangaImage {
  contentType: string
  body: Buffer
}
