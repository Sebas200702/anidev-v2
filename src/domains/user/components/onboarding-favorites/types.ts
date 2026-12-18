/**
 * @module domains/user/components/onboarding-favorites/types
 */
import type {
  FavoriteGroup,
  FavoriteItem,
  FavoriteType,
} from '@user/mappers/favorite-item'

/** Props of `OnboardingFavorites`. */
export interface OnboardingFavoritesProps {
  picked: FavoriteItem[]
  groups: Record<FavoriteType, FavoriteGroup[]>
  /** Tab open at first. */
  initialType: FavoriteType
}

/** What the tray needs to draw a favourite. */
export type PickedItem = Pick<FavoriteItem, 'key' | 'title' | 'imageUrl'>
