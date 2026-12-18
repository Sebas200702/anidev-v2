/**
 * @module domains/settings/components/profile-panel/types
 */
import type { OnboardingProfileProps } from '@user/components/onboarding-profile/types'

/** What the panel needs; without `userId` it is the page of a visitor. */
export type ProfilePanelProps = Omit<
  OnboardingProfileProps,
  'links' | 'joined' | 'userId'
> & { userId?: string }
