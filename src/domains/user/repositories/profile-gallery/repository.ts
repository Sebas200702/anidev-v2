/**
 * Catalog checks behind profile gallery picks.
 *
 * @module domains/user/repositories/profile-gallery/repository
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeMedia } from '@db/schemas/anime-media'
import { safeAnimeFloor } from '@anime/repositories/parental-floor'
import { PROFILE_BANNER_MEDIA_TYPE } from '@user/constants'
import { wrapDb } from '@shared/errors/db-errors'
import { and, eq } from 'drizzle-orm'

const safeAnime = safeAnimeFloor(anime.malId, anime.rating)

/** Repository of the catalog lookups used to validate gallery picks. */
export const profileGalleryRepository = {
  /**
   * Whether the anime exists, is not adult-rated and has usable banner art.
   *
   * @param animeId - MyAnimeList anime id
   * @param mediaType - `banner` for the anime's own banner, or `background` for gallery variants
   * @returns `true` when its art can be used as a profile banner
   * @throws {InfraError} On database failure
   */
  async hasSafeAnimeBanner(
    animeId: number,
    mediaType: 'banner' | 'background' = PROFILE_BANNER_MEDIA_TYPE
  ): Promise<boolean> {
    return wrapDb(
      '[HAS_SAFE_ANIME_BANNER]',
      { animeId, mediaType },
      async () => {
        const rows = await db
          .select({ id: animeMedia.id })
          .from(anime)
          .innerJoin(animeMedia, eq(animeMedia.animeId, anime.malId))
          .where(
            and(
              eq(anime.malId, animeId),
              eq(animeMedia.mediaType, mediaType),
              safeAnime
            )
          )
          .limit(1)
        return rows.length > 0
      }
    )
  },
}
