/**
 * Application service of the anime landing.
 *
 * @module domains/anime/services/anime-landing/service
 */
import {
  animeLandingCache,
  animeSeasonFeatureCache,
  animeStudioNameCache,
} from '@anime/cache/anime-landing'
import {
  LANDING_FORMATS,
  LANDING_GENRES,
  LANDING_STUDIOS,
  animeLandingRepository,
} from '@anime/repositories/anime-landing'
import type { AnimeLanding, SeasonFeature } from '@anime/types'
import { buildMediaUrl } from '@media/mappers/media-url'
import { toWeekday } from '@anime/utils/jst'
import { byListOrder, toAiringSlots, toBannerUrl } from './helpers'
import { loadRecentEpisodes } from './recent'

/** One page of the season list, the pool of the closing CTA. */
const PICKS = 12

export const animeLandingService = {
  /**
   * @returns Weekly slots, genre and format counts, the studios and the
   * episodes around now
   * @throws {InfraError} On database failure
   */
  async getLanding(): Promise<AnimeLanding> {
    return animeLandingCache.wrap('all', async () => {
      const [airing, genres, formats, studios, recent] = await Promise.all([
        animeLandingRepository.findAiring(),
        animeLandingRepository.findGenres(),
        animeLandingRepository.findFormats(),
        animeLandingRepository.findStudios(),
        loadRecentEpisodes(Date.now()),
      ])
      return {
        recent,
        airing: toAiringSlots(airing),
        genres: byListOrder(genres, LANDING_GENRES).map(
          ({ name, count, artId }) => ({
            name,
            count,
            artUrl: artId === null ? null : toBannerUrl(artId),
          })
        ),
        formats: byListOrder(formats, LANDING_FORMATS),
        studios: byListOrder(studios, LANDING_STUDIOS).map(
          ({ malId, name, hasLogo }) => ({
            malId,
            name,
            logoUrl: hasLogo
              ? buildMediaUrl({
                  entity: 'studio',
                  type: 'logo',
                  entity_id: malId,
                })
              : null,
          })
        ),
      }
    })
  },

  /** @returns The first studio of an anime, or `null` */
  async getStudioName(malId: number): Promise<string | null> {
    const { studio } = await animeStudioNameCache.wrap(malId, async () => ({
      studio: await animeLandingRepository.findStudioName(malId),
    }))
    return studio
  },

  /**
   * @param season - Season name in any case (`Fall`)
   * @returns The season's best-known anime with a banner, or `null`
   * @throws {InfraError} On database failure
   */
  async getSeasonFeature(
    season: string,
    year: number
  ): Promise<SeasonFeature | null> {
    const name = season.toLowerCase()
    const { feature } = await animeSeasonFeatureCache.wrap(
      `${name}-${year}`,
      async () => {
        const row = await animeLandingRepository.findSeasonFeature(name, year)
        if (!row) return { feature: null }
        const { broadcastDay, ...rest } = row
        const picks = await animeLandingRepository.findPickFacts(
          name,
          year,
          PICKS
        )
        return {
          feature: {
            ...rest,
            day: toWeekday(broadcastDay),
            bannerUrl: toBannerUrl(row.malId),
            picks,
          },
        }
      }
    )
    return feature
  },
}
