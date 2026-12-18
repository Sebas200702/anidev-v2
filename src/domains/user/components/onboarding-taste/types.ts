/**
 * @module domains/user/components/onboarding-taste/types
 */
import type { FavoriteType } from '@user/mappers/favorite-item'

/** One genre tile. */
export interface GenreOption {
  id: number
  name: string
  /** Missing when its anime has no artwork; the tile is then plain. */
  imageUrl?: string
}

/** Props of `OnboardingTaste`. */
export interface OnboardingTasteProps {
  genres: GenreOption[]
  interests: FavoriteType[]
  /** Liked genres, including any that has no tile. */
  likedGenres: number[]
}
