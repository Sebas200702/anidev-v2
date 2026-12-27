/**
 * Maps the stored assets of one entity to individually addressable items.
 *
 * @module domains/media/mappers/media-items/mapper
 */
import { detectMediaSource } from '@media/mappers/media-assets'
import { buildMediaUrl } from '@media/mappers/media-url'
import type { MediaAsset } from '@media/types/media-types'
import { normalizeAssetSize } from '@media/utils/image/normalize-media-util'
import { toSlotTag } from '@media/utils/picture-tag'
import type { MediaItem } from './types'

/**
 * Maps every asset of one entity, preserving order.
 *
 * @remarks
 * The `/media` resolver selects an asset by a 1-based index inside its
 * (type, size, source) group, in repository order (`priority`, `id`). The
 * index is therefore computed over the **whole** list here — filtering or
 * paginating afterwards keeps every URL pointing at the same asset.
 *
 * @param entity - Entity segment of the URL (`anime`, `manga`)
 * @param entityId - MyAnimeList id
 * @param assets - All of the entity's rows, ordered by priority then id
 * @returns Items with origin-relative proxy URLs
 *
 * @see {@link mapFilteredMediaAssets} — the resolver-side grouping
 * @example
 * ```typescript
 * mapMediaItems('anime', 1, rows)[0]
 * // { id: 7, mediaType: 'banner', size: 'default', source: 'anilist',
 * //   url: '/media/anime/1/banner/default/1?source=anilist' }
 * ```
 */
export const mapMediaItems = (
  entity: string,
  entityId: number,
  assets: MediaAsset[]
): MediaItem[] => {
  const groupCounts = new Map<string, number>()

  return assets.map(({ id, mediaType, src, size: rawSize }) => {
    const size = normalizeAssetSize(rawSize)
    const source = detectMediaSource(src)
    const groupKey = `${mediaType}:${size}:${source}`
    const index = (groupCounts.get(groupKey) ?? 0) + 1
    groupCounts.set(groupKey, index)

    return {
      id,
      mediaType,
      size,
      source,
      url: buildMediaUrl({
        entity,
        entity_id: entityId,
        type: mediaType,
        size,
        index,
        source,
        version: toSlotTag(mediaType, index, src),
      }),
    }
  })
}
