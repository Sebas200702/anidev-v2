/**
 * The stored file of each image. The `/media` address of an image cannot be
 * fetched from the server itself.
 *
 * @module domains/news/services/lit-artwork/files
 */
import type { NewsImage } from '@news/services/news-artwork'
import type { NewsEntity } from '@news/types'
import { logger } from '@utils/logger-util'

export type Ref = Pick<NewsEntity, 'type' | 'id'>

/** Loaded on use, so that judging pictures needs no database. */
const rowsOf = async ({ type, id }: Ref) => {
  if (type === 'anime') {
    const media = await import('@media/services/get-anime-media')
    return media.getAnimeMedia(id)
  }
  if (type !== 'manga') return []
  const media = await import('@media/repositories/manga-media')
  return media.mangaMediaRepository.getMediaByMangaId(id)
}

/** Only of the images given, which passed the parental floor. */
export const storedFiles = async (
  entry: Ref | undefined,
  images: NewsImage[]
): Promise<Map<number, string>> => {
  if (!entry || images.length === 0) return new Map()
  try {
    const rows = await rowsOf(entry)
    return new Map(rows.map(({ id, src }) => [id, src]))
  } catch (error) {
    logger.warn({ reason: (error as Error).name }, 'News image files not read')
    return new Map()
  }
}
