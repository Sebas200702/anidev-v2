/**
 * Builds the image gallery of a character or a person.
 *
 * @module domains/media/mappers/entity-gallery/mapper
 */
import { mapMediaItems, type MediaItem } from '@media/mappers/media-items'
import type { MediaAsset } from '@media/types/media-types'
import { toPictureKey } from '@media/utils/picture-key'
import { isProviderPlaceholderUrl } from '@media/utils/provider-placeholder'

/**
 * One item per stored picture, placeholders left out.
 *
 * @remarks
 * `/media` numbers the character and staff rows of a group by `id`, without
 * placeholders, so the URLs are built in that order; the items keep the order
 * of `assets` (priority).
 *
 * @param entity - Entity segment of the URL
 * @param entityId - MyAnimeList id
 * @param assets - Rows of the entity, ordered by priority then id
 */
export const mapEntityGallery = (
  entity: 'character' | 'staff',
  entityId: number,
  assets: MediaAsset[]
): MediaItem[] => {
  const usable = assets.filter(({ src }) => !isProviderPlaceholderUrl(src))
  const addressed = mapMediaItems(
    entity,
    entityId,
    usable.toSorted((a, b) => a.id - b.id)
  )
  const byId = new Map(addressed.map((item) => [item.id, item]))
  const seen = new Set<string>()
  return usable.flatMap(({ id, src }) => {
    const key = toPictureKey(src)
    const item = byId.get(id)
    if (!item || seen.has(key)) return []
    seen.add(key)
    return [item]
  })
}
