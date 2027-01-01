/**
 * Types of the TV home.
 *
 * @module domains/tv/services/tv-home/types
 */
import type { CarouselItem } from '@anime/types'
import type { Locale } from '@shared/i18n/locales'
import type { TvCardData } from '@tv/utils/card-data'

export interface TvHomeRequest {
  /** Season on air. */
  season: { name: string; year: number }
  locale?: Locale
}

export interface TvHomeRail {
  /** English heading, translated by the page. */
  title: string
  items: TvCardData[]
}

export interface TvHome {
  /** The anime over the rails; `null` when the carousel has none. */
  featured: CarouselItem | null
  /** Rails that loaded and have something to show. */
  rails: TvHomeRail[]
}
