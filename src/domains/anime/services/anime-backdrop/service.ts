/**
 * Banner of entity pages (manga, characters, people, artists, studios,
 * magazines) taken from the artwork of their most popular anime.
 *
 * @module domains/anime/services/anime-backdrop/service
 */
import { animeBackdropCache } from '@anime/cache/anime-backdrop'
import { animeBackdropRepository } from '@anime/repositories/anime-backdrop'
import { buildMediaUrl } from '@media/mappers/media-url'
import { logger } from '@utils/logger-util'

const pickBackdropUrl = async (
  animeIds: number[]
): Promise<string | undefined> => {
  const pick = await animeBackdropRepository.findBest(animeIds)
  if (!pick) return undefined
  return buildMediaUrl({
    entity: 'anime',
    type: pick.mediaType,
    entity_id: pick.animeId,
  })
}

/**
 * Coordinates the pick and its cache. The backdrop is decorative, so a
 * failure degrades to `undefined` (plain hero) and is never cached.
 */
export const animeBackdropService = {
  /**
   * Picks the best existing backdrop among some anime.
   *
   * @param animeIds - Candidate MAL ids (an entity hands over ~20)
   * @returns The `/media` URL of the background (else banner) of the most
   * popular non-adult candidate that has one, or `undefined`
   *
   * @example
   * ```ts
   * await animeBackdropService.getBackdropUrl([5114, 9253])
   * // '/media/anime/5114/background'
   * ```
   */
  getBackdropUrl(animeIds: number[]): Promise<string | undefined> {
    const ids = [...new Set(animeIds)].sort((a, b) => a - b)
    return this.getScopedBackdropUrl(`ids:${ids.join(',')}`, async () => ids)
  },

  /**
   * Like {@link animeBackdropService.getBackdropUrl} but cached per entity, so
   * the candidate query is skipped on a hit.
   *
   * @param scope - Stable entity key (`character:422`)
   * @param loadAnimeIds - Loads the candidates; runs on a cache miss only
   */
  async getScopedBackdropUrl(
    scope: string,
    loadAnimeIds: () => Promise<number[]>
  ): Promise<string | undefined> {
    try {
      const cached = await animeBackdropCache.get(scope)
      if (cached) return cached.url
      const url = await pickBackdropUrl(await loadAnimeIds())
      await animeBackdropCache.set(scope, { url })
      return url
    } catch (error) {
      logger.warn({ err: error, scope }, 'anime backdrop unavailable')
      return undefined
    }
  },
}
