/**
 * Catalog search of the favourites step.
 *
 * @module domains/user/components/onboarding-favorites/search
 */
import {
  type FavoriteItem,
  type FavoriteType,
  toAnimeFavorite,
  toMangaFavorite,
  toMusicFavorite,
} from '@user/mappers/favorite-item'

const LIMIT = '24'

const MAPPERS = {
  anime: toAnimeFavorite,
  manga: toMangaFavorite,
  music: toMusicFavorite,
} as const

/**
 * Searches one catalog.
 *
 * @throws When the request fails or is aborted
 */
export const searchFavorites = async (
  type: FavoriteType,
  query: string,
  signal: AbortSignal
): Promise<FavoriteItem[]> => {
  const params = new URLSearchParams({ q: query, type, limit: LIMIT })
  const response = await fetch(`/api/search?${params}`, { signal })
  if (!response.ok) throw new Error(`Search failed: ${response.status}`)
  const { data } = await response.json()
  // The endpoint answers with the cards of the type that was asked for.
  return data.map(MAPPERS[type])
}
