/**
 * @module domains/settings/components/profile-panel/types
 */
import type { ProfileImageKind } from '@user/utils/profile-image'
import type {
  ImagePick,
  OnboardingProfileProps,
} from '@user/components/onboarding-profile/types'

/** What the panel needs; without `userId` it is the page of a visitor. */
export type ProfilePanelProps = Omit<
  OnboardingProfileProps,
  'links' | 'joined' | 'userId'
> & { userId?: string }

/** One picture on the panel. */
export interface Picture {
  kind: ProfileImageKind
  /** What is kept now. */
  current: ImagePick
  show: (pick: ImagePick) => void
  /** Gallery key of a picture address, when the dialog knows it. */
  findKey: (src: string) => string | undefined
}
