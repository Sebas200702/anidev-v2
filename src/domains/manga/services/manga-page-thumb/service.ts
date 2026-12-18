/**
 * Resolves the image of the page where a reader stopped.
 *
 * @module domains/manga/services/manga-page-thumb/service
 * @remarks
 * Page URLs are signed and expire after 6 h, so they cannot be stored; the
 * continue list points at the page-thumb route, which signs the page again at
 * the light size on every request. The upstream page list of a chapter is
 * cached for a few minutes (never the signed token), so a home full of cards
 * does not call a provider per request. Anything that goes wrong (no source,
 * page out of range, database, provider or signing failure) answers the manga
 * cover, so a card never shows a broken image. Adult works (the `safe`
 * parental floor, fail-closed for unknown ids) always answer the cover. The result is always a path
 * under `/api/manga/image/` or `/media/manga/`.
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import { mangaSafetyRepository } from '../../repositories/manga-safety'
import type { ParsedChapterId } from '@manga/utils/manga-chapter-id'
import {
  getCachedMangaPageList,
  setCachedMangaPageList,
  type MangaPageList,
} from '../../cache/manga-page-list'
import {
  MANGA_IMAGE_PROXY_PATH,
  mintMangaImageToken,
} from '../manga-image-token'
import { mangaPagesService } from '../manga-pages'

const coverUrl = (malId: number): string =>
  buildMediaUrl({
    entity: 'manga',
    entity_id: malId,
    type: 'cover',
    size: 'large',
  })

const loadPageList = async (
  malId: number,
  chapterId: number
): Promise<MangaPageList | undefined> => {
  const cached = await getCachedMangaPageList(malId, chapterId)
  if (cached) return cached
  const resolved = await mangaPagesService.resolveUpstream(malId, chapterId)
  if (!resolved || resolved.urls.length === 0) return undefined
  const list = { urls: resolved.urls, headers: resolved.headers }
  await setCachedMangaPageList(malId, chapterId, list)
  return list
}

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
      // Public route: adult works never expose their pages (parental floor).
      if (!(await mangaSafetyRepository.isSafe(malId))) return coverUrl(malId)
      const list = await loadPageList(malId, chapter.id)
      const url = list?.urls[page]
      if (!list || !url) return coverUrl(malId)
      const token = mintMangaImageToken({ url, headers: list.headers })
      return `${MANGA_IMAGE_PROXY_PATH}${token}?size=light`
    } catch {
      return coverUrl(malId)
    }
  },
}
