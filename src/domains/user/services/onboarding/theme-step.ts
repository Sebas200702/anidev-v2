/**
 * Data of the onboarding step that chooses the look.
 *
 * @module domains/user/services/onboarding/theme-step
 */
import { getAnimeMediaByIds } from '@media/services/get-anime-media'
import type { OnboardingThemeProps } from '@user/components/onboarding-theme/types'
import { buildBannerVariants } from '@user/mappers/profile-gallery'
import { favoritesService } from '@user/services/favorites'
import type { UserProfile } from '@user/types'
import { DEFAULT_APPEARANCE } from '@utils/theme'
import { PLACEHOLDER_IMAGE, PREVIEW_HERO, PREVIEW_POSTERS } from './constants'
import { getFavorites, loadProfile } from './helpers'

/** The look chosen so far and what the preview is drawn with. */
const buildThemeProps = async (
  profile: UserProfile | undefined
): Promise<OnboardingThemeProps> => {
  const [favorites, suggestions, media] = await Promise.all([
    profile && getFavorites(profile),
    favoritesService.getSuggestions([]),
    getAnimeMediaByIds([PREVIEW_HERO.animeId], ['background']),
  ])
  const suggest = (type: 'anime' | 'music') =>
    suggestions[type].flatMap(({ items }) => items)
  const posters = new Map(
    [...(favorites?.anime ?? []), ...suggest('anime')].map((item) => [
      item.key,
      item,
    ])
  )
  const [heroImage] = buildBannerVariants(
    PREVIEW_HERO.animeId,
    media[PREVIEW_HERO.animeId] ?? []
  )
  return {
    appearance: profile?.preferences?.appearance ?? DEFAULT_APPEARANCE,
    preview: {
      avatar: profile?.avatar ?? PLACEHOLDER_IMAGE,
      hero: { ...PREVIEW_HERO, imageUrl: heroImage ?? PLACEHOLDER_IMAGE },
      posters: [...posters.values()].slice(0, PREVIEW_POSTERS),
      song: favorites?.music[0] ?? suggest('music')[0],
    },
  }
}

/** Data of the onboarding step; `undefined` without a profile. */
export const loadThemeStep = async (
  userId: string
): Promise<OnboardingThemeProps | undefined> => {
  const profile = await loadProfile(userId)
  return profile && buildThemeProps(profile)
}

/** Data of the theme preferences, which a visitor has too. */
export const loadThemeSettings = async (
  userId: string | undefined
): Promise<OnboardingThemeProps> =>
  buildThemeProps(userId ? await loadProfile(userId) : undefined)
