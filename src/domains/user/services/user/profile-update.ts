/**
 * Owner-only partial profile update (replaces an uploaded avatar object).
 *
 * @module domains/user/services/user/profile-update
 */
import { mapUserProfile } from '@user/mappers/user'
import { userPolicies } from '@user/policies/user'
import { mapProfileIdentityPatchToDb } from '@user/mappers/user-identity'
import { userRepository } from '@user/repositories/user'
import { userProfileCache } from '@user/cache'
import { deleteQuietly } from '@user/services/profile-image/helpers'
import { userNotFound, userUnauthorized } from '@user/errors'
import type { UpdateUserProfileParams } from '@user/types/user-service-types'

export const patchUserProfile = async ({
  userId,
  targetId,
  input,
}: UpdateUserProfileParams) => {
  if (!userPolicies.canEditUserProfile({ userId, targetId })) {
    throw userUnauthorized(targetId)
  }

  const patch = mapProfileIdentityPatchToDb(input)
  // An avatar URL from the body replaces any uploaded object: drop its key
  // so the stored object is not orphaned.
  const replacesAvatar = patch.avatar !== undefined
  const replaced = replacesAvatar
    ? await userRepository.replaceProfileImage(
        targetId,
        { ...patch, avatarKey: null },
        'avatarKey'
      )
    : undefined
  const updated = replacesAvatar
    ? replaced?.profile
    : await userRepository.updateProfile(targetId, patch)
  if (!updated) {
    throw userNotFound(targetId)
  }

  await userProfileCache.invalidate(targetId)
  await deleteQuietly(replaced?.previousKey ?? null)
  return mapUserProfile({ userProfile: updated })
}
