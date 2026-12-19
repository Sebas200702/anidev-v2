/**
 * Maps a manga row into its compact card payload.
 *
 * @module domains/manga/mappers/manga/card-mapper
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import type { MangaCard, MangaDB } from '@manga/types'

/**
 * Maps a work row into its compact card payload.
 *
 * @param work - The `manga` row
 * @returns Public card DTO with CDN URLs
 */
export const mapMangaCard = (work: MangaDB): MangaCard => {
  const imageUrl = buildMediaUrl({
    entity: 'manga',
    type: 'cover',
    size: 'large',
    entity_id: work.malId,
  })
  const smallImageUrl = buildMediaUrl({
    entity: 'manga',
    type: 'cover',
    size: 'small',
    entity_id: work.malId,
  })
  return {
    malId: work.malId,
    title: work.title,
    titleEnglish: work.titleEnglish || null,
    titleJapanese: work.titleJapanese || null,
    type: work.type,
    year: work.year ?? 0,
    status: work.status ?? 'Unknown',
    score: work.score ?? null,
    chapters: work.chapters ?? null,
    imageUrl,
    smallImageUrl,
    altImageText: work.title,
  }
}
