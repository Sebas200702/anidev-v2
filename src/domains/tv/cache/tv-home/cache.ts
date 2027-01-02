/**
 * Cache of what the TV home draws.
 *
 * @module domains/tv/cache/tv-home/cache
 * @remarks
 * **Key:** `tv:home:v<N>:draw`, one for everybody and every language: the
 * texts are written afterwards.
 * **Staleness:** {@link CacheTtl.Medium} (1 h). The home of the site draws
 * other shelves on every visit; here Back has to find the same card again.
 */
import type { CarouselItem } from '@anime/types'
import { CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import type { HomeSection } from '@search/services/home-sections'

export interface TvHomeDraw {
  slides: CarouselItem[]
  sections: HomeSection[]
}

export const tvHomeCache = defineCache<TvHomeDraw>({
  prefix: 'tv:home',
  version: 'tvHome',
  ttl: CacheTtl.Medium,
})
