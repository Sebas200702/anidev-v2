/**
 * Cached look, picture and settings of a user, read on every page they open.
 *
 * @module domains/user/cache/user-appearance/cache
 */
import { cacheDel, cacheGet, cacheSet } from '@lib/cache'
import { CACHE_VERSIONS, CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import type { AccountSettings } from '@settings/schemas'
import type { Appearance } from '@utils/theme'

/** Wrapped, so "never chose one" is cached too. */
export interface StoredAppearance {
  appearance: Appearance | null
  avatar: string | null
  settings: AccountSettings | null
}

export const userAppearanceCache = {
  key: (userId: string) =>
    `${CacheKeyPrefix.UserAppearance}:v${CACHE_VERSIONS.userAppearance}:${userId}`,

  async get(userId: string): Promise<StoredAppearance | null> {
    return cacheGet<StoredAppearance>(this.key(userId))
  },

  async set(userId: string, value: StoredAppearance): Promise<void> {
    return cacheSet<StoredAppearance>(this.key(userId), value, {
      ttlSeconds: CacheTtl.Medium,
    })
  },

  async invalidate(userId: string) {
    return cacheDel(this.key(userId))
  },
}
