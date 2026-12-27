/**
 * Stale-while-error caches of the artist page reads.
 *
 * @module domains/music/cache/artist-detail/cache
 * @remarks Key `music:artist-detail:<view>:<stable args>`, fresh for {@link CacheTtl.Medium}.
 */
import type { AnimeMediaItem } from '@anime/types'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { defineCache } from '@lib/cache/define-cache'
import { stableStringify } from '@lib/cache/stable-stringify'
import { CACHE_VERSIONS } from '@lib/cache/versions'
import type { ArtistAnimePage } from '@music/services/artist-detail'
import type { ArtistDetail } from '@music/types'

/** Builds an artist cache key, e.g. `music:artist-detail:detail:4214`. */
export const artistDetailCacheKey = (view: string, args: unknown): string =>
  `${CacheKeyPrefix.MusicArtistDetail}:${view}:${stableStringify(args)}`

/** Cache of the artist profile per artist id. */
export const artistDetailCache = defineCache<ArtistDetail, [id: number]>({
  key: (id) =>
    artistDetailCacheKey(`detail:v${CACHE_VERSIONS.artistDetail}`, id),
  ttl: CacheTtl.Medium,
})

/** Cache of one page of an artist's anime per `{ id, page, limit }`. */
export const artistAnimeCache = defineCache<ArtistAnimePage, [args: object]>({
  key: (args) => artistDetailCacheKey('anime', args),
  ttl: CacheTtl.Medium,
})

/** Cache of the gallery of an artist per artist id. */
export const artistMediaCache = defineCache<AnimeMediaItem[], [id: number]>({
  key: (id) => artistDetailCacheKey(`media:v${CACHE_VERSIONS.artistMedia}`, id),
  ttl: CacheTtl.Medium,
})
