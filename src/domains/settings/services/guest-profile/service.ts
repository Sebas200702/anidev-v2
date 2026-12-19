/**
 * Data of the profile page for somebody without an account.
 *
 * @module domains/settings/services/guest-profile/service
 * @remarks
 * The pictures of the gallery work without an account; the name and the
 * choice stay in this browser (`site.profile`).
 */
import { pickDefaultImages } from '@user/mappers/profile-gallery'
import { profileGalleryService } from '@user/services/profile-gallery'
import { PLACEHOLDER_IMAGE } from '@user/services/onboarding/constants'
import { logger } from '@utils/logger-util'
import type { ProfilePanelProps } from '@settings/components/profile-panel/types'

/** The same suggestion for every visitor, so nothing here is personal. */
const SEED = 'visitor'

const loadGallery = async () => {
  try {
    return await profileGalleryService.getGallery()
  } catch (error) {
    logger.warn({ err: error }, 'Profile gallery unavailable')
    return []
  }
}

/** What the profile panel shows a visitor. */
export const loadGuestProfile = async (): Promise<ProfilePanelProps> => {
  const gallery = await loadGallery()
  const { avatar, banner } = pickDefaultImages(gallery, SEED)
  return {
    hasProfile: false,
    identity: { name: '', birthday: '', gender: '' },
    images: {
      avatar: { src: avatar?.imageUrl ?? PLACEHOLDER_IMAGE },
      banner: { src: banner?.imageUrl ?? PLACEHOLDER_IMAGE },
    },
    gallery,
    canUpload: false,
  }
}
