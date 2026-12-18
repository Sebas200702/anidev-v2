/**
 * Rotating backgrounds of the sign-in and registration pages.
 *
 * @module domains/auth/services/auth-artwork/service
 */
import { animeCarouselService } from '@anime/services/anime-carousel'
import {
  type AuthArtworkSlide,
  mapAuthArtwork,
} from '@auth/mappers/auth-artwork'
import { logger } from '@utils/logger-util'

export const authArtworkService = {
  /**
   * Draws a set of popular anime, different on every visit.
   *
   * @returns The slides; empty when the catalog is unavailable, because
   * signing in must not depend on decoration
   */
  async getSlides(): Promise<AuthArtworkSlide[]> {
    try {
      const { items } = await animeCarouselService.getCarousel()
      return items.filter((item) => item.bannerImage).map(mapAuthArtwork)
    } catch (error) {
      logger.warn({ err: error }, 'Auth artwork unavailable')
      return []
    }
  },
}
