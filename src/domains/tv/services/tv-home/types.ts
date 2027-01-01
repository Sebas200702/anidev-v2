/**
 * Types of the TV home.
 *
 * @module domains/tv/services/tv-home/types
 */
import type { AnimeCard, CarouselItem } from '@anime/types'

export interface TvHomeRequest {
  /** Season on air. */
  season: { name: string; year: number }
}

export interface TvHomeRail {
  /** English heading, translated by the page. */
  title: string
  items: AnimeCard[]
}

export interface TvHome {
  /** The anime over the rails; `null` when the carousel has none. */
  featured: CarouselItem | null
  /** Rails that loaded and have something to show. */
  rails: TvHomeRail[]
}
