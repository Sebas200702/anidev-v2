/**
 * Cache keys of the printed-media detail payloads.
 *
 * @module domains/manga/cache/manga-detail/keys
 */

import { CACHE_VERSIONS } from '@lib/cache/versions'

/**
 * Keys of the detail (`/api/manga/:malId`) and extended (`/full`) payloads.
 *
 * @remarks
 * The stale copy of each lives under the same key with a `:stale` suffix.
 * `detail` is `v2` (slug and url changed) and `full` is `v2`: relation urls
 * carry the canonical slug.
 */
export const mangaDetailCacheKeys = {
  detail: (mangaId: number) =>
    `manga:detail:v${CACHE_VERSIONS.mangaDetail}:${mangaId}`,
  full: (mangaId: number) =>
    `manga:full:v${CACHE_VERSIONS.mangaFull}:${mangaId}`,
  related: (mangaId: number) =>
    `manga:related:v${CACHE_VERSIONS.mangaRelated}:${mangaId}`,
}
