/**
 * Rotating backgrounds of the sign-in and registration pages.
 *
 * @module domains/auth/services/auth-artwork/service
 */
import { animeCarouselService } from '@anime/services/anime-carousel'
import { authArtworkCache } from '@auth/cache/auth-artwork'
import {
  type AuthArtworkSlide,
  mapAuthArtwork,
} from '@auth/mappers/auth-artwork'
import { logger } from '@utils/logger-util'

const drawSlides = async (): Promise<AuthArtworkSlide[]> => {
  const { items } = await animeCarouselService.getCarousel()
  return items.filter((item) => item.bannerImage).map(mapAuthArtwork)
}

export const authArtworkService = {
  /**
   * A set of popular anime, the same for everyone for a day.
   *
   * @remarks A set too small to rotate is returned but not cached.
   * @returns The slides; empty when the catalog is unavailable, because
   * signing in must not depend on decoration
   */
  async getSlides(): Promise<AuthArtworkSlide[]> {
    try {
      return await authArtworkCache
        .with({ shouldCache: (slides) => slides.length >= 2 })
        .wrap(drawSlides)
    } catch (error) {
      logger.warn({ err: error }, 'Auth artwork unavailable')
      return []
    }
  },
}
