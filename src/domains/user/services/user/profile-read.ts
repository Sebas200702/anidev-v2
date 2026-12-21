/**
 * Cached profile read with owner-only projection.
 *
 * @module domains/user/services/user/profile-read
 */
import { mapUserProfile } from '@user/mappers/user'
import { userPolicies } from '@user/policies/user'
import {
  publicUserProfileSchema,
  userProfileSchema,
} from '@user/schemas/user-schema'
import { userRepository } from '@user/repositories/user'
import { userProfileCache } from '@user/cache'
import { userNotFound, userUnauthorized } from '@user/errors'
import type { GetUserProfileParams } from '@user/types/user-service-types'

export const readUserProfile = async ({
  userId,
  targetId,
}: GetUserProfileParams) => {
  // The cache stores the *full* (owner-level) mapped payload so a single
  // cached entry can serve every caller; private sections are projected
  // out at read time based on the caller (see below). Never store a
  // variant per actor blindly — that would multiply cache keys and leak.
  const cachedProfile = await userProfileCache
    .with({ schema: userProfileSchema })
    .wrap(targetId, async () => {
      if (!userPolicies.canViewUserProfile({ userId, targetId })) {
        throw userUnauthorized(targetId)
      }

      const userProfileDB = await userRepository.getUserProfileById(targetId)

      if (!userProfileDB) {
        throw userNotFound(targetId)
      }

      return mapUserProfile({
        userProfile: userProfileDB,
      })
    })

  // Owner-only projection applied *after* the cache read so anonymous and
  // non-owner callers never see another user's private sections even on a
  // cache-warm request (owner read first).
  const projection = { ...cachedProfile }
  if (!userPolicies.canViewUserPreferences({ userId, targetId })) {
    delete projection.preferences
  }
  if (!userPolicies.canViewUserHistory({ userId, targetId })) {
    delete projection.history
  }
  // Everyone but the owner gets the public fields only.
  if (!userPolicies.canViewUserIdentity({ userId, targetId })) {
    return publicUserProfileSchema.parse(projection)
  }
  return projection
}
