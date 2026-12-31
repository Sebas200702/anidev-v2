/**
 * The catalog images of an entry, the only artwork an article may use.
 *
 * @module domains/news/services/news-artwork/service
 */
import { animeMediaService } from '@anime/services/anime-media'
import { mapMediaItems } from '@media/mappers/media-items'
import { mangaMediaRepository } from '@media/repositories/manga-media'
import type { NewsEntity } from '@news/types'
import { DomainError } from '@shared/errors/app-error'

export interface NewsImage {
  id: number
  type: string
  url: string
}

const IMAGE_TYPES = new Set([
  'background',
  'banner',
  'poster',
  'cover',
  'image',
  'screenshot',
])

type Ref = Pick<NewsEntity, 'type' | 'id'> | null

/** The anime read also applies the parental floor. */
const read = async ({ type, id }: NonNullable<Ref>) => {
  if (type === 'anime') {
    const input = { malId: id, page: 1, limit: 200 }
    return (await animeMediaService.getMediaPage(input)).value.list
  }
  if (type !== 'manga') return []
  const assets = await mangaMediaRepository.getMediaByMangaId(id)
  return mapMediaItems('manga', id, assets)
}

export const newsArtworkService = {
  /**
   * What the entry holds for the `catalog` blocks of a draft. Loaded on use:
   * the public pages read artwork here and need none of it.
   */
  async context(entry: Ref, signals?: { facts: unknown }[]) {
    if (!entry) return null
    const { storyContext } = await import('@news/services/story-context')
    return storyContext(entry, signals)
  },

  /** Anime and manga only; the other entries have no artwork to offer. */
  async options(entry: Ref): Promise<NewsImage[]> {
    if (!entry) return []
    try {
      return (await read(entry))
        .filter((item) => IMAGE_TYPES.has(item.mediaType))
        .map(({ id, mediaType, url }) => ({ id, type: mediaType, url }))
    } catch (error) {
      if (error instanceof DomainError) return []
      throw error
    }
  },
}
