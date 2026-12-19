/**
 * Cache of the profile image gallery.
 *
 * @module domains/user/cache/profile-gallery/cache
 * @remarks
 * One global entry (`user:gallery:v{n}`): every user is offered the same
 * images. TTL {@link CacheTtl.Long}.
 */
import { CACHE_VERSIONS, CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import type { GalleryGroup } from '@user/mappers/profile-gallery'

/** Gallery groups, one global entry. */
export const profileGalleryCache = defineCache<GalleryGroup[], []>({
  key: () =>
    `${CacheKeyPrefix.ProfileGallery}:v${CACHE_VERSIONS.profileGallery}`,
  ttl: CacheTtl.Long,
})
