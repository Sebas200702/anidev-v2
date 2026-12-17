/**
 * Reads shared by the onboarding steps.
 *
 * @module domains/user/services/onboarding/helpers
 */
import { mapUserProfile } from '@user/mappers/user'
import { userRepository } from '@user/repositories/user'
import { favoritesService } from '@user/services/favorites'
import type { UserProfile } from '@user/types'

/** Profile straight from the database, or `undefined` without one. */
export const loadProfile = async (userId: string) => {
  const row = await userRepository.getUserProfileById(userId)
  return row ? mapUserProfile({ userProfile: row }) : undefined
}

/** Favourites of a profile, with title and picture. */
export const getFavorites = (profile: UserProfile) =>
  favoritesService.getFavorites({
    anime: profile.preferences?.favoriteAnimes ?? [],
    manga: profile.preferences?.favoriteMangas ?? [],
    music: profile.preferences?.favoriteMusic ?? [],
  })
