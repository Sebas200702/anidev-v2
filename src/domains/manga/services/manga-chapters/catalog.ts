/**
 * Joins readable chapters with the batch metadata catalog.
 *
 * @module domains/manga/services/manga-chapters/catalog
 * @remarks
 * The catalog (`manga_chapter_info`) is language independent and keyed by
 * chapter number; reading rows are per language. A chapter's thumbnail is
 * its volume cover (`/media/manga/:id/volume/:n`), else the manga cover.
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import type { MangaCatalogChapterRow } from '../../repositories/manga-catalog'
import type { MangaChapterItem } from './types'

/** Thumbnail width requested from `/media` (2× a 48 px slot). */
export const CHAPTER_THUMB_WIDTH = 96

const thumbnailUrl = (malId: number, volume: number | null): string =>
  volume !== null && Number.isInteger(volume) && volume > 0
    ? buildMediaUrl({
        entity: 'manga',
        entity_id: malId,
        type: 'volume',
        index: volume,
        width: CHAPTER_THUMB_WIDTH,
      })
    : buildMediaUrl({
        entity: 'manga',
        entity_id: malId,
        type: 'cover',
        width: CHAPTER_THUMB_WIDTH,
      })

/**
 * Adds volume, publication date and thumbnail to each item; the reading
 * language's own title wins, the catalog title fills the gap.
 */
export const withCatalog = (
  malId: number,
  items: MangaChapterItem[],
  catalog: readonly MangaCatalogChapterRow[]
): MangaChapterItem[] => {
  const byNumber = new Map(catalog.map((row) => [Number(row.number), row]))
  return items.map((item) => {
    const info = byNumber.get(item.number)
    const volume = info?.volume == null ? null : Number(info.volume)
    return {
      ...item,
      title: item.title ?? info?.title ?? null,
      volume,
      publishedAt: info?.publishedAt ?? null,
      thumbnailUrl: thumbnailUrl(malId, volume),
    }
  })
}
