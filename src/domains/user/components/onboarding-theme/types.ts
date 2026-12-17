/**
 * @module domains/user/components/onboarding-theme/types
 */
import type { FavoriteItem } from '@user/mappers/favorite-item'
import type { Appearance } from '@utils/theme'

/** What the small AniDev of the preview shows. */
export interface ThemePreviewProps {
  avatar: string
  hero: { title: string; meta: string; imageUrl: string }
  posters: FavoriteItem[]
  song?: FavoriteItem
}

/** Props of `OnboardingTheme`. */
export interface OnboardingThemeProps {
  appearance: Appearance
  preview: ThemePreviewProps
}
