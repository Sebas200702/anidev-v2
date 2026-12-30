/**
 * Data of the onboarding pages.
 *
 * @module domains/user/services/onboarding/service
 */
import type { Locale } from '@shared/i18n/locales'
import type { User } from '@lib/auth/server'
import { isStorageEnabled } from '@lib/storage'
import type { OnboardingProfileProps } from '@user/components/onboarding-profile/types'
import { pickDefaultImages } from '@user/mappers/profile-gallery'
import { userRepository } from '@user/repositories/user'
import { profileGalleryService } from '@user/services/profile-gallery'
import { logger } from '@utils/logger-util'
import { PLACEHOLDER_IMAGE } from './constants'

/** The pickers are optional: without them a name and an upload still work. */
const loadGallery = async () => {
  try {
    return await profileGalleryService.getGallery()
  } catch (error) {
    logger.warn({ err: error }, 'Profile gallery unavailable')
    return []
  }
}

/**
 * Loads the profile step: what is already saved, suggestions for the rest.
 *
 * @remarks
 * Reads the profile row directly: right after signing up the cached profile
 * would still be missing.
 * @param user - Signed-in user
 */
export const loadProfileStep = async (
  user: User,
  locale?: Locale
): Promise<Omit<OnboardingProfileProps, 'links'>> => {
  const [profile, gallery] = await Promise.all([
    userRepository.getUserProfileById(user.id),
    loadGallery(),
  ])
  const { avatar, banner } = pickDefaultImages(gallery, user.id)
  const fullName = [profile?.name ?? user.name, profile?.lastName]
    .filter(Boolean)
    .join(' ')
  return {
    userId: user.id,
    hasProfile: Boolean(profile),
    identity: {
      name: fullName,
      birthday: profile?.birthday ?? '',
      gender: profile?.gender ?? '',
    },
    images: {
      avatar: profile?.avatar
        ? { src: profile.avatar }
        : {
            src: avatar?.imageUrl ?? PLACEHOLDER_IMAGE,
            key: avatar && `character:${avatar.id}`,
          },
      banner: profile?.banner
        ? { src: profile.banner }
        : {
            src: banner?.imageUrl ?? PLACEHOLDER_IMAGE,
            key: banner && `anime:${banner.animeId}:${banner.variant}`,
          },
    },
    joined: new Intl.DateTimeFormat(locale === 'es-419' ? locale : 'en-US', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(user.createdAt)),
    gallery,
    canUpload: isStorageEnabled(),
  }
}
