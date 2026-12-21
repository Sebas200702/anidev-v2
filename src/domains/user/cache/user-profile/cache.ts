/**
 * User profile read-through cache, key `user:profile:{userId}`.
 *
 * @module domains/user/cache/user-profile/cache
 * @remarks
 * Holds the full mapped {@link UserProfile}, TTL {@link CacheTtl.Medium}; read through by
 * {@link userService.getUserProfile}.
 * @example
 * ```typescript
 * const cached = await userProfileCache.get('user-123')
 * ```
 */
import { cacheDel } from '@lib/cache/cache-primitives'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import { userAppearanceCache } from '@user/cache/user-appearance'
import type { UserProfile } from '@user/types/user-types'

const profileCache = defineCache<UserProfile>({
  prefix: CacheKeyPrefix.UserProfile,
  ttl: CacheTtl.Medium,
})

/** Profile cache per user id, plus `invalidate`. */
export const userProfileCache = {
  ...profileCache,
  /** Drops the profile and the look cached with it; call from write paths. */
  invalidate: async (userId: string) => {
    await Promise.all([
      cacheDel(profileCache.key(userId)),
      userAppearanceCache.invalidate(userId),
    ])
  },
}
