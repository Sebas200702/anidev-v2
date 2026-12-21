/**
 * Cached look, picture and settings of a user, read on every page they open.
 *
 * @module domains/user/cache/user-appearance/cache
 */
import { cacheDel } from '@lib/cache/cache-primitives'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import type { AccountSettings } from '@settings/schemas'
import type { Appearance } from '@utils/theme'

/** Wrapped, so "never chose one" is cached too. */
export interface StoredAppearance {
  appearance: Appearance | null
  avatar: string | null
  settings: AccountSettings | null
}

const appearanceCache = defineCache<StoredAppearance>({
  prefix: CacheKeyPrefix.UserAppearance,
  version: 'userAppearance',
  ttl: CacheTtl.Medium,
})

/** Appearance of a user per id, plus `invalidate`. */
export const userAppearanceCache = {
  ...appearanceCache,
  invalidate: (userId: string) => cacheDel(appearanceCache.key(userId)),
}
