/**
 * Redis cache for the backgrounds of the sign-in pages.
 *
 * @module domains/auth/cache/auth-artwork/cache
 */
import type { AuthArtworkSlide } from '@auth/mappers/auth-artwork'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import { CACHE_VERSIONS } from '@lib/cache/versions'

/** One set for everyone, key `auth:artwork:v{N}`; Long TTL (one day). */
export const authArtworkCache = defineCache<AuthArtworkSlide[], []>({
  key: () => `${CacheKeyPrefix.AuthArtwork}:v${CACHE_VERSIONS.authArtwork}`,
  ttl: CacheTtl.Long,
})
