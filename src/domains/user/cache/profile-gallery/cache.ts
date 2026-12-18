/**
 * Cache of the profile image gallery.
 *
 * @module domains/user/cache/profile-gallery/cache
 * @remarks
 * One global entry (`user:gallery:v{n}`): every user is offered the same
 * images. TTL {@link CacheTtl.Long}.
 */
import { cacheGet, cacheSet } from '@lib/cache'
import { CACHE_VERSIONS, CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import type { GalleryGroup } from '@user/mappers/profile-gallery'

export const profileGalleryCache = {
  key: () =>
    `${CacheKeyPrefix.ProfileGallery}:v${CACHE_VERSIONS.profileGallery}`,

  async get(): Promise<GalleryGroup[] | null> {
    return cacheGet<GalleryGroup[]>(this.key())
  },

  async set(groups: GalleryGroup[]): Promise<void> {
    return cacheSet<GalleryGroup[]>(this.key(), groups, {
      ttlSeconds: CacheTtl.Long,
    })
  },
}
