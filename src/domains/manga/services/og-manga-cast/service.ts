/**
 * Avatars of the cast and staff an Open Graph card draws.
 *
 * @module domains/manga/services/og-manga-cast/service
 */
import { cacheGet } from '@lib/cache'
import { mangaDetailCacheKeys } from '@manga/cache/manga-detail'
import { mapMangaCharacters, mapMangaStaff } from '@manga/mappers/manga-page'
import { ogMangaCastRepository } from '@manga/repositories/og-manga-cast'
import { buildMediaUrl } from '@media/mappers/media-url'
import type { MangaFullDetails } from '@manga/types'

const avatarUrl = (entity: 'character' | 'staff', id: number): string =>
  buildMediaUrl({ entity, type: 'poster', size: 'small', entity_id: id })

/**
 * `/media` avatar URLs, first `limit` in page order.
 *
 * @remarks Reads the page's cached payload when it is there, else one
 * indexed query limited to `limit` rows: the characters tab no longer builds
 * the page (relations, backdrop, every voice actor) for six pictures.
 */
export const ogMangaCastService = {
  async getCharacterAvatars(
    mangaId: number,
    limit: number
  ): Promise<Array<string | null>> {
    const full = await cacheGet<MangaFullDetails>(
      mangaDetailCacheKeys.full(mangaId)
    )
    if (full) {
      return mapMangaCharacters(full.characters)
        .slice(0, limit)
        .map(({ imageUrl }) => imageUrl)
    }
    const ids = await ogMangaCastRepository.getCharacterIds(mangaId, limit)
    return ids.map((id) => avatarUrl('character', id))
  },

  async getStaffAvatars(
    mangaId: number,
    limit: number
  ): Promise<Array<string | null>> {
    const full = await cacheGet<MangaFullDetails>(
      mangaDetailCacheKeys.full(mangaId)
    )
    if (full) {
      return mapMangaStaff(full.staff)
        .slice(0, limit)
        .map(({ person }) => person.imageUrl)
    }
    const ids = await ogMangaCastRepository.getStaffIds(mangaId, limit)
    return ids.map((id) => avatarUrl('staff', id))
  },
}
