/**
 * Builds the image gallery of a character, a person or an artist.
 *
 * @module domains/media/mappers/entity-gallery/mapper
 */
import { toMediaCredit } from '@media/mappers/media-credit'
import { mapMediaItems, type MediaItem } from '@media/mappers/media-items'
import type { MediaAsset, MediaCredit } from '@media/types/media-types'
import { toPictureKey } from '@media/utils/picture-key'
import { isProviderPlaceholderUrl } from '@media/utils/provider-placeholder'
import { isUnsafeArtworkUrl } from '@media/utils/unsafe-artwork'

/**
 * One item per stored picture, placeholders left out.
 *
 * @remarks
 * `/media` numbers the rows of a group by `id`, without placeholders, so the
 * URLs are built in that order; the items keep the order of `assets`
 * (priority). Rows marked `duplicateOf` are numbered like the rest, then left
 * out, so marking one moves no URL.
 *
 * @param entity - Entity segment of the URL
 * @param entityId - MyAnimeList id (`artist.id` for an artist)
 * @param assets - Rows of the entity, ordered by priority then id
 */
export const mapEntityGallery = (
  entity: 'character' | 'staff' | 'artist' | 'studio' | 'magazine',
  entityId: number,
  assets: MediaAsset[]
): (MediaItem & { credit?: MediaCredit })[] => {
  const usable = assets.filter(
    ({ src }) => !isProviderPlaceholderUrl(src) && !isUnsafeArtworkUrl(src)
  )
  // `/media` resolves logos by priority, the other entities' rows by id.
  const isLogos = entity === 'studio' || entity === 'magazine'
  const addressed = mapMediaItems(
    entity,
    entityId,
    isLogos ? usable : usable.toSorted((a, b) => a.id - b.id)
  )
  const byId = new Map(addressed.map((item) => [item.id, item]))
  const seen = new Set<string>()
  return usable.flatMap((asset) => {
    const { id, src, duplicateOf } = asset
    if (duplicateOf != null) return []
    const key = isLogos ? src : toPictureKey(src)
    const item = byId.get(id)
    if (!item || seen.has(key)) return []
    seen.add(key)
    const credit = toMediaCredit(asset)
    return [credit ? { ...item, credit } : item]
  })
}
