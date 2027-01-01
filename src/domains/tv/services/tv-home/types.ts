/**
 * Types of the TV home.
 *
 * @module domains/tv/services/tv-home/types
 */
import type { CarouselItem } from '@anime/types'
import type { TvBlock } from '@tv/utils/tv-blocks'

export interface TvHome {
  /** The anime over the page, one at a time. */
  slides: CarouselItem[]
  /** Sections that loaded and have something to show. */
  blocks: TvBlock[]
}
