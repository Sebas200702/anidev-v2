/**
 * Resolves the image of the page where a reader stopped.
 *
 * @module domains/manga/services/manga-page-thumb/service
 * @remarks
 * Page URLs are signed and expire after 6 h, so they cannot be stored; the
 * continue list points at the page-thumb route, which signs the page again at
 * the light size on every request. Anything that goes wrong (no source, page
 * out of range, database or provider failure) answers the manga cover, so a
 * card never shows a broken image.
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import type { ParsedChapterId } from '@manga/utils/manga-chapter-id'
import { mangaPagesService } from '../manga-pages'

const coverUrl = (malId: number): string =>
  buildMediaUrl({
    entity: 'manga',
    entity_id: malId,
    type: 'cover',
    size: 'large',
  })

export const mangaPageThumbService = {
  /**
   * @param malId - MyAnimeList id of the manga
   * @param chapter - Parsed chapter id of the reader URL
   * @param page - 0-based page index
   * @returns Same-origin URL: the signed light page, or the cover
   */
  async resolve(
    malId: number,
    chapter: ParsedChapterId,
    page: number
  ): Promise<string> {
    if (chapter.kind !== 'stored') return coverUrl(malId)
    try {
      const state = await mangaPagesService.getPages(malId, chapter.id)
      const found = state.pages.find((item) => item.index === page)
      return found ? `${found.url}?size=light` : coverUrl(malId)
    } catch {
      return coverUrl(malId)
    }
  },
}
