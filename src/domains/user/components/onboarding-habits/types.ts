/**
 * @module domains/user/components/onboarding-habits/types
 */
import type { FavoriteItem } from '@user/mappers/favorite-item'
import type { PreferencesUpdate } from '@user/schemas/user-preferences-write-schema'

export type HabitName = 'frequency' | 'fanaticLevel' | 'preferredFormat'

export type Habits = Partial<Pick<PreferencesUpdate, HabitName>>

/** The profile so far, shown beside the questions. */
export interface ProfileSummary {
  name: string
  avatar: string
  banner: string
  favorites: FavoriteItem[]
  genres: string[]
}

/** Props of `OnboardingHabits`. */
export interface OnboardingHabitsProps {
  habits: Habits
  profile: ProfileSummary
}
