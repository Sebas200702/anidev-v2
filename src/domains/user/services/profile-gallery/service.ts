/**
 * Characters and banners a user can pick for their profile.
 *
 * @module domains/user/services/profile-gallery/service
 */
import { withCache } from '@lib/cache'
import { getAnimeMediaByIds } from '@media/services/get-anime-media'
import { profileGalleryCache } from '@user/cache'
import { GALLERY_ANIME_POOL } from '@user/constants'
import {
  buildBannerVariants,
  type GalleryGroup,
  mapProfileGallery,
} from '@user/mappers/profile-gallery'
import { profileGalleryCastRepository } from '@user/repositories/profile-gallery'

const BACKGROUND_ONLY = ['background'] as const

const computeGallery = async (): Promise<GalleryGroup[]> => {
  const animes =
    await profileGalleryCastRepository.getPopularAnime(GALLERY_ANIME_POOL)
  const ids = animes.map(({ malId }) => malId)
  const [cast, mediaByAnime] = await Promise.all([
    profileGalleryCastRepository.getCast(ids),
    getAnimeMediaByIds(ids, BACKGROUND_ONLY),
  ])
  return mapProfileGallery({ animes, cast, mediaByAnime })
}

export const profileGalleryService = {
  /**
   * Loads the gallery, grouped by anime, through the cache.
   *
   * @throws {InfraError} On repository failures
   */
  async getGallery(): Promise<GalleryGroup[]> {
    return withCache({
      key: profileGalleryCache.key(),
      getCache: () => profileGalleryCache.get(),
      setCache: (_, groups) => profileGalleryCache.set(groups),
      compute: computeGallery,
    })
  },

  /**
   * Resolves a banner pick to its URL.
   *
   * @param variant - Position shown by the picker, from 1
   * @returns The `/media` URL, or `undefined` when there is no such banner
   */
  async getBannerUrl(
    animeId: number,
    variant: number
  ): Promise<string | undefined> {
    const media = await getAnimeMediaByIds([animeId], BACKGROUND_ONLY)
    return buildBannerVariants(animeId, media[animeId] ?? [])[variant - 1]
  },
}
