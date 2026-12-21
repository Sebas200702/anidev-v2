/**
 * Avatars of the cast and staff an Open Graph card draws.
 *
 * @module domains/anime/services/og-anime-cast/service
 */
import { animeCharacterCache } from '@anime/cache/anime-character'
import { animeStaffCache } from '@anime/cache/anime-staff'
import { ogAnimeCastRepository } from '@anime/repositories/og-anime-cast'
import { buildMediaUrl } from '@media/mappers/media-url'

const avatarUrl = (entity: 'character' | 'staff', id: number): string =>
  buildMediaUrl({
    entity,
    entity_id: id,
    type: 'poster',
    size: 'small',
    source: 'myanimelist',
  })

/**
 * `/media` avatar URLs, first `limit` in page order.
 *
 * @remarks Reads the page's cached list when it is there, else one indexed
 * query limited to `limit` rows, not the whole cast with voice actors.
 */
export const ogAnimeCastService = {
  async getCharacterAvatars(
    animeId: number,
    limit: number
  ): Promise<Array<string | null>> {
    const cached = await animeCharacterCache.get(animeId)
    if (cached) return cached.slice(0, limit).map(({ imageUrl }) => imageUrl)
    const ids = await ogAnimeCastRepository.getCharacterIds(animeId, limit)
    return ids.map((id) => avatarUrl('character', id))
  },

  async getStaffAvatars(
    animeId: number,
    limit: number
  ): Promise<Array<string | null>> {
    const cached = await animeStaffCache.get(animeId)
    if (cached) {
      return cached.slice(0, limit).map(({ person }) => person.imageUrl)
    }
    const ids = await ogAnimeCastRepository.getStaffIds(animeId, limit)
    return ids.map((id) => avatarUrl('staff', id))
  },
}
