/**
 * @module domains/user/components/onboarding-favorites/constants
 */
import type { FavoriteType } from '@user/mappers/favorite-item'

/** Favourites drawn in the tray; the rest are counted. */
export const TRAY_SLOTS = 10

export const FAVORITE_TABS: readonly {
  type: FavoriteType
  label: string
  /** Search field label. */
  search: string
}[] = [
  { type: 'anime', label: 'Anime', search: 'Search anime' },
  { type: 'manga', label: 'Manga', search: 'Search manga' },
  { type: 'music', label: 'Music', search: 'Search songs, artists or anime' },
]
