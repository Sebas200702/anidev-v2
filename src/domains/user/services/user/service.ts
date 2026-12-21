/**
 * Application service for user profile reads and writes.
 *
 * @module domains/user/services/user/service
 * @remarks
 * Coordinates authorization ({@link userPolicies}), persistence
 * ({@link userRepository}), mapping ({@link mapUserProfile}), and
 * read-through caching ({@link userProfileCache}) for profile retrieval
 * plus owner-only create/update on the write path.
 *
 * **Read flow** (see {@link userService.getUserProfile})
 * 1. Cache lookup via {@link userProfileCache} for `targetId`.
 * 2. On miss: authorize (`canViewUserProfile`), load, map, store.
 *
 * **Write flow** (create/update)
 * 1. Authorize ownership via `canEditUserProfile` against the session actor.
 * 2. Detect conflict (create) or not-found (update) using the repository.
 * 3. Persist via the repository with reverse-mapped identity columns.
 * 4. Invalidate the cached profile so subsequent reads are fresh.
 * 5. Map the returned row to the public {@link UserProfile} shape.
 *
 * @see {@link userPolicies}
 * @see {@link userRepository}
 * @see {@link userProfileCache}
 */
import { mapUserProfile } from '@user/mappers/user'
import { userPolicies } from '@user/policies/user'
import {
  mapProfileIdentityPatchToDb,
  mapProfileIdentityToDb,
} from '@user/mappers/user-identity'
import { userRepository } from '@user/repositories/user'
import { userProfileCache } from '@user/cache'
import {
  type ProfileStatus,
  resolveProfileStatus,
} from '@user/utils/profile-status'
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { userProfileConflict, userUnauthorized } from '@user/errors'
import type { UserProfile } from '@user/types'
import { readUserProfile } from './profile-read'
import { patchUserProfile } from './profile-update'
import type {
  CreateUserProfileParams,
  GetUserProfileParams,
  UpdateUserProfileParams,
} from '@user/types/user-service-types'

/**
 * Coordinates authorization, persistence, mapping, and caching for profiles.
 *
 * @see {@link GetUserProfileParams}
 * @see {@link CreateUserProfileParams}
 * @see {@link UpdateUserProfileParams}
 */
export const userService = {
  /**
   * Loads a user profile when the caller is allowed to view it.
   *
   * @see {@link userProfileCache.key}
   * @see {@link mapUserProfile}
   * @example
   * ```typescript
   * const profile = await userService.getUserProfile({
   *   userId: session.userId,
   *   targetId: params.userId,
   * })
   * ```
   */
  async getUserProfile({ userId, targetId }: GetUserProfileParams) {
    return readUserProfile({ userId, targetId })
  },

  /**
   * Creates a profile for the authenticated actor and invalidates cache.
   *
   * @param params - Session user id and validated create input
   * @returns Mapped {@link UserProfile} for the new row
   * @throws {UserUnauthorizedError} When the actor cannot edit the target
   * @throws {UserProfileConflictError} When a profile already exists for the actor
   * @throws {DbError} When the database insert fails
   * @see {@link mapProfileIdentityToDb}
   * @see {@link userProfileCache.invalidate}
   */
  async createUserProfile({ userId, input }: CreateUserProfileParams) {
    if (!userPolicies.canEditUserProfile({ userId, targetId: userId })) {
      throw userUnauthorized(userId)
    }

    const row = mapProfileIdentityToDb({ id: userId, input })
    const inserted = await userRepository.createProfile(row)
    if (!inserted) {
      throw userProfileConflict(userId)
    }

    await userProfileCache.invalidate(userId)

    return mapUserProfile({ userProfile: inserted })
  },

  /**
   * Applies a partial identity update for the authenticated actor and busts cache.
   *
   * @param params - Session user id, target id, validated patch input
   * @returns Mapped {@link UserProfile} for the updated row
   * @throws {UserUnauthorizedError} When the actor cannot edit the target
   * @throws {UserNotFoundError} When no profile row matches the target
   * @throws {DbError} When the database update fails
   * @see {@link mapProfileIdentityPatchToDb}
   * @see {@link userProfileCache.invalidate}
   */
  async updateUserProfile({
    userId,
    targetId,
    input,
  }: UpdateUserProfileParams) {
    return patchUserProfile({ userId, targetId, input })
  },

  /**
   * Resolves the onboarding status for a user's own profile through the cached
   * read path, returning `'missing'` when no profile row exists.
   *
   * @param userId - Authenticated user id
   * @returns `'missing' | 'incomplete' | 'complete'`
   * @throws {InfraError} When the underlying cache/DB read fails
   */
  async getProfileStatus(userId: string): Promise<ProfileStatus> {
    try {
      const profile = await userService.getUserProfile({
        userId,
        targetId: userId,
      })
      // Own read (`userId === targetId`): the full owner payload.
      return resolveProfileStatus(profile as UserProfile)
    } catch (error) {
      if (
        error instanceof DomainError &&
        error.code === ErrorCodes.USER_NOT_FOUND
      ) {
        return 'missing'
      }
      throw error
    }
  },
}
