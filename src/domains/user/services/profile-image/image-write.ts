/**
 * Profile image writes: point the image at a URL or commit an upload.
 *
 * @module domains/user/services/profile-image/image-write
 */
import { publicUrl } from '@lib/storage'
import { userProfileCache } from '@user/cache'
import { userNotFound } from '@user/errors'
import { mapUserProfile } from '@user/mappers/user'
import { userRepository } from '@user/repositories/user'
import {
  deleteQuietly,
  imagePatch,
  KEY_COLUMN,
  loadOwnProfile,
} from '@user/services/profile-image/helpers'
import type { ProfileImageActor } from '@user/services/profile-image/types'
import type { ProfileImageKind } from '@user/utils/profile-image'
import { ValidationError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

export const invalidPick = (message: string, details: unknown) =>
  new ValidationError(ErrorCodes.VALIDATION_ERROR, message, details)

/** Points `kind` at `url` (no stored object) and drops any previous upload. */
export const setImage = async (
  actor: ProfileImageActor,
  kind: ProfileImageKind,
  url: string | null
) => {
  await loadOwnProfile(actor)
  const replaced = await userRepository.replaceProfileImage(
    actor.targetId,
    imagePatch(kind, url, null),
    KEY_COLUMN[kind]
  )
  if (!replaced) throw userNotFound(actor.targetId)
  await userProfileCache.invalidate(actor.targetId)
  await deleteQuietly(replaced.previousKey)
  return mapUserProfile({ userProfile: replaced.profile })
}

/**
 * Updates the row to the new object, removing that object if it fails.
 *
 * @returns The updated row and the key the update replaced
 */
export const commitUpload = async (
  targetId: string,
  kind: ProfileImageKind,
  key: string
) => {
  try {
    const replaced = await userRepository.replaceProfileImage(
      targetId,
      imagePatch(kind, publicUrl(key), key),
      KEY_COLUMN[kind]
    )
    if (!replaced) throw userNotFound(targetId)
    return replaced
  } catch (error) {
    await deleteQuietly(key)
    throw error
  }
}
