/**
 * @module domains/user/components/onboarding-profile/types
 */
import type { GalleryGroup } from '@user/mappers/profile-gallery'
import type { OnboardingStepLinks } from '@user/utils/onboarding-steps'
import type { ProfileImageKind } from '@user/utils/profile-image'

export type ProfileFieldName = 'name' | 'birthday' | 'gender'

/** Answers of the form, as typed. */
export type ProfileIdentity = Record<ProfileFieldName, string>

/** An image the page opens with. */
export interface InitialImage {
  src: string
  /** Gallery key when it is only a suggestion and still has to be saved. */
  key?: string
}

/** A chosen image that is not saved yet: a gallery item or an upload. */
export interface ImagePick {
  src: string
  /** `character:<id>` or `anime:<id>:<variant>`. */
  key?: string
  /** Small copy already on screen, shown while `src` loads. */
  thumb?: string
  file?: File
}

export type ImagePicks = Partial<Record<ProfileImageKind, ImagePick>>

/** Props of `OnboardingProfile`. */
export interface OnboardingProfileProps {
  userId: string
  /** Whether the profile row exists (Google creates it on sign-up). */
  hasProfile: boolean
  identity: ProfileIdentity
  images: Record<ProfileImageKind, InitialImage>
  /** `December 2026`. */
  joined: string
  gallery: GalleryGroup[]
  /** Uploads need object storage. */
  canUpload: boolean
  links: OnboardingStepLinks
}
