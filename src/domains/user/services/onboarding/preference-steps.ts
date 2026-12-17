/**
 * Data of the onboarding steps that fill the preferences of a profile.
 *
 * @module domains/user/services/onboarding/preference-steps
 * @remarks
 * They read the profile row directly: the previous step has just written it.
 * Each returns `undefined` without a profile, which the first step creates.
 */
import { getAnimeMediaByIds } from '@media/services/get-anime-media'
import type { OnboardingFavoritesProps } from '@user/components/onboarding-favorites/types'
import type { OnboardingHabitsProps } from '@user/components/onboarding-habits/types'
import type { OnboardingTasteProps } from '@user/components/onboarding-taste/types'
import { PREFERRED_FORMATS } from '@user/constants'
import type { FavoriteItem } from '@user/mappers/favorite-item'
import { buildBannerVariants } from '@user/mappers/profile-gallery'
import { mapUserProfile } from '@user/mappers/user'
import { favoritesRepository } from '@user/repositories/favorites'
import { userRepository } from '@user/repositories/user'
import { favoritesService } from '@user/services/favorites'
import type { UserProfile } from '@user/types'
import { toSizedMediaUrl } from '@utils/media-variant'
import { GENRE_TILES, PLACEHOLDER_IMAGE } from './constants'

const TILE_WIDTH = 640

const loadProfile = async (userId: string) => {
  const row = await userRepository.getUserProfileById(userId)
  return row ? mapUserProfile({ userProfile: row }) : undefined
}

const getFavorites = (profile: UserProfile) =>
  favoritesService.getFavorites({
    anime: profile.preferences?.favoriteAnimes ?? [],
    manga: profile.preferences?.favoriteMangas ?? [],
    music: profile.preferences?.favoriteMusic ?? [],
  })

const getGenreNames = async (ids: number[] = []): Promise<string[]> => {
  const names = await favoritesRepository.getGenreNames(ids)
  return ids.flatMap((id) => names.get(id) ?? [])
}

/** Takes one of each list in turn, so every kind is seen first. */
const interleave = (lists: FavoriteItem[][]): FavoriteItem[] =>
  Array.from({ length: Math.max(...lists.map(({ length }) => length)) })
    .flatMap((_, index) => lists.map((list) => list[index]))
    .filter((item) => item !== undefined)

/** What the user comes for and the genres they like. */
export const loadTasteStep = async (
  userId: string
): Promise<OnboardingTasteProps | undefined> => {
  const [profile, media] = await Promise.all([
    loadProfile(userId),
    getAnimeMediaByIds(
      GENRE_TILES.map(({ animeId }) => animeId),
      ['background']
    ),
  ])
  if (!profile) return
  return {
    interests: profile.preferences?.interests ?? [],
    likedGenres: profile.preferences?.favoriteGenres ?? [],
    genres: GENRE_TILES.map(({ id, name, animeId, variant }) => {
      const images = buildBannerVariants(animeId, media[animeId] ?? [])
      const imageUrl = images[variant - 1] ?? images[0]
      return {
        id,
        name,
        imageUrl: imageUrl && toSizedMediaUrl(imageUrl, TILE_WIDTH),
      }
    }),
  }
}

/** Favourites already picked and titles to pick from. */
export const loadFavoritesStep = async (
  userId: string
): Promise<OnboardingFavoritesProps | undefined> => {
  const profile = await loadProfile(userId)
  if (!profile) return
  const genres = await getGenreNames(profile.preferences?.favoriteGenres)
  const [{ anime, manga, music }, groups] = await Promise.all([
    getFavorites(profile),
    favoritesService.getSuggestions(genres),
  ])
  return {
    picked: [...anime, ...manga, ...music],
    groups,
    initialType: profile.preferences?.interests?.[0] ?? 'anime',
  }
}

/** The last questions beside the profile made so far. */
export const loadHabitsStep = async (
  userId: string
): Promise<OnboardingHabitsProps | undefined> => {
  const profile = await loadProfile(userId)
  if (!profile) return
  const [{ anime, manga, music }, genres] = await Promise.all([
    getFavorites(profile),
    getGenreNames(profile.preferences?.favoriteGenres),
  ])
  const { frequency, fanaticLevel, preferredFormat } = profile.preferences ?? {}
  return {
    habits: {
      frequency,
      fanaticLevel,
      preferredFormat: PREFERRED_FORMATS.find(
        (format) => format === preferredFormat
      ),
    },
    profile: {
      name: [profile.name, profile.lastName].filter(Boolean).join(' '),
      avatar: profile.avatar ?? PLACEHOLDER_IMAGE,
      banner: profile.banner ?? PLACEHOLDER_IMAGE,
      favorites: interleave([anime, manga, music]),
      genres,
    },
  }
}
