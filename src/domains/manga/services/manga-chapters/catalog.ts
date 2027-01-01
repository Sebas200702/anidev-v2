/**
 * Joins readable chapters with the batch metadata catalog.
 *
 * @module domains/manga/services/manga-chapters/catalog
 * @remarks
 * The catalog (`manga_chapter_info`) is language independent and keyed by
 * chapter number; reading rows are per language. A chapter's thumbnail is
 * its volume cover (`/media/manga/:id/volume/:n`), else the manga cover. A
 * chapter the catalog does not place, or does not list at all (`53.6`), takes
 * the volume its neighbours prove, if any.
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import { toNumberedChapterId } from '@manga/utils/manga-chapter-id'
import { createVolumeResolver } from '@manga/utils/manga-volume-inference'
import type { MangaCatalogChapterRow } from '@manga/repositories/manga-catalog'
import type {
  MangaCatalogItem,
  MangaChapterItem,
} from '@manga/types/manga-chapters-service-types'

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

/** Catalog rows (oldest first) as list items, newest first. */
export const toCatalogItems = (
  malId: number,
  catalog: readonly MangaCatalogChapterRow[]
): MangaCatalogItem[] => {
  const resolveVolume = createVolumeResolver(catalog)
  return catalog
    .map((row) => {
      const number = Number(row.number)
      const volume = resolveVolume(number)
      return {
        id: toNumberedChapterId(number),
        number,
        title: row.title,
        pageCount: null,
        volume,
        publishedAt: row.publishedAt,
        thumbnailUrl: thumbnailUrl(malId, volume),
      }
    })
    .reverse()
}

/**
 * Adds volume, publication date and thumbnail to each item. Catalog titles are
 * English: they win in English (uploads carry notes such as `v2 :`) and only
 * fill the gap in any other language.
 */
export const withCatalog = (
  malId: number,
  items: MangaChapterItem[],
  catalog: readonly MangaCatalogChapterRow[]
): MangaChapterItem[] => {
  const byNumber = new Map(catalog.map((row) => [Number(row.number), row]))
  const resolveVolume = createVolumeResolver(catalog)
  return items.map((item) => {
    const info = byNumber.get(item.number)
    const volume = resolveVolume(item.number)
    return {
      ...item,
      title:
        (item.language === 'en'
          ? (info?.title ?? item.title)
          : (item.title ?? info?.title)) ?? null,
      volume,
      publishedAt: info?.publishedAt ?? null,
      thumbnailUrl: thumbnailUrl(malId, volume),
    }
  })
}
