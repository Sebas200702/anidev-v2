/**
 * Chapter list of a manga, grouped by chapter across providers and enriched
 * with the batch metadata catalog (title, volume, date, thumbnail).
 *
 * @module domains/manga/services/manga-chapters/service
 * @remarks
 * Read-only: it never triggers a scraper refresh (the page loader does), so
 * it is safe for the hydration polling endpoint. The pending flag fails open.
 */
import { isMangaPending } from '@manga/cache/manga-source-state'
import { mangaCatalogRepository } from '@manga/repositories/manga-catalog'
import { mangaChapterRepository } from '@manga/repositories/manga-chapter'
import type { MangaChapterSources } from '@manga/repositories/manga-chapter'
import { groupChapters } from './group'
import { toCatalogItems, withCatalog } from './catalog'
import { orderLanguages, pickLanguage } from './language'
import type {
  MangaCatalogItem,
  MangaChaptersState,
} from '@manga/types/manga-chapters-service-types'

export const mangaChaptersService = {
  /**
   * Lists the chapters the metadata catalog knows, readable or not.
   *
   * @param malId - MyAnimeList id of the work
   * @returns Newest first; `[]` when the work was not ingested
   * @throws {InfraError} On database failure
   */
  async listCatalog(malId: number): Promise<MangaCatalogItem[]> {
    return toCatalogItems(
      malId,
      await mangaCatalogRepository.getChapters(malId)
    )
  },

  /**
   * Lists the chapters of one language.
   *
   * @param malId - MyAnimeList id of the work
   * @param language - Wanted (or preferred) language; falls back to the
   * language with the most chapters when omitted or not stored, in which case
   * `requestedLanguage` carries what was missed
   * @throws {InfraError} On database failure
   */
  async list(malId: number, language?: string): Promise<MangaChaptersState> {
    const [summary, pending] = await Promise.all([
      mangaChapterRepository.getLanguageSummary(malId),
      isMangaPending(malId),
    ])
    const pick = pickLanguage(summary, language)
    if (!pick) return { chapters: [], languages: [], pending }

    const languages = orderLanguages(summary, pick.chosen)
    const [rows, catalog] = await Promise.all([
      mangaChapterRepository.getChapters(malId, pick.chosen),
      mangaCatalogRepository.getChapters(malId),
    ])
    return {
      chapters: withCatalog(malId, groupChapters(rows), catalog),
      languages,
      pending,
      activeLanguage: pick.chosen,
      ...(pick.missing ? { requestedLanguage: pick.missing } : {}),
    }
  },
  /**
   * Resolves one stored chapter with its providers by priority.
   *
   * @param malId - MyAnimeList id of the work
   * @param chapterId - `manga_chapter.id`
   * @returns `undefined` when the chapter does not exist or belongs to
   * another work
   * @throws {InfraError} On database failure
   */
  async getChapterSources(
    malId: number,
    chapterId: number
  ): Promise<MangaChapterSources | undefined> {
    return mangaChapterRepository.getChapterSources(malId, chapterId)
  },

  /**
   * Finds the chapter after a stored one, in the same language.
   *
   * @param malId - MyAnimeList id of the work
   * @param chapterId - `manga_chapter.id` of the chapter just read
   * @returns `null` when it was the last chapter or is unknown
   * @throws {InfraError} On database failure
   */
  async next(
    malId: number,
    chapterId: number
  ): Promise<{ id: number; number: number } | null> {
    const found = await mangaChapterRepository.findNext(malId, chapterId)
    return found ? { id: found.id, number: Number(found.number) } : null
  },
}
