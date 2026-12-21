/**
 * The "Light" size of a page: for "Manga pages: Light" on mobile data.
 *
 * @module domains/manga/services/manga-image/light
 * @remarks
 * A webp no wider than {@link LIGHT_WIDTH} px. When the image cannot be
 * re-encoded the original is served, so a page never fails because of it.
 */
import { optimizeImageBuffer } from '@media/utils/image/optimize-util'
import type { CachedMangaImage } from '@manga/cache/manga-image-cache'

/** Wide enough for a phone screen at 2x of a page. */
export const LIGHT_WIDTH = 960
const LIGHT_QUALITY = 60

/** Suffix that keeps the light copy next to the original in the cache. */
export const LIGHT_KEY_SUFFIX = '#light'

export type MangaImageSize = 'original' | 'light'

/** The lighter copy of `image`, or `undefined` when it cannot be made. */
export const lightenImage = async ({
  body,
}: CachedMangaImage): Promise<CachedMangaImage | undefined> => {
  try {
    const { buffer, mimeType } = await optimizeImageBuffer(body, {
      width: LIGHT_WIDTH,
      quality: LIGHT_QUALITY,
      format: 'webp',
    })
    return { contentType: mimeType, body: buffer }
  } catch {
    return undefined
  }
}
