/**
 * Chapter list of a manga, grouped by chapter across providers and enriched
 * with the batch metadata catalog (title, volume, date, thumbnail).
 *
 * @module domains/manga/services/manga-chapters/service
 * @remarks
 * Read-only: it never triggers a scraper refresh (the page loader does), so
 * it is safe for the hydration polling endpoint. The pending flag fails open.
 */
import { isMangaPending } from '../../cache/manga-source-state'
import { mangaCatalogRepository } from '../../repositories/manga-catalog'
import { mangaChapterRepository } from '../../repositories/manga-chapter'
import type { MangaChapterSourceRow } from '../../repositories/manga-chapter'
import { toCatalogItems, withCatalog } from './catalog'
import { orderLanguages, pickLanguage } from './language'
import type {
  MangaCatalogItem,
  MangaChapterItem,
  MangaChaptersState,
} from './types'

/** Folds provider rows into one item per chapter, providers by priority. */
const groupChapters = (rows: MangaChapterSourceRow[]): MangaChapterItem[] => {
  const byId = new Map<number, MangaChapterItem>()
  const priorities = new Map<number, Map<string, number>>()
  for (const row of rows) {
    const item = byId.get(row.id) ?? {
      id: row.id,
      number: Number(row.number),
      language: row.language,
      title: row.title,
      pageCount: null,
      providers: [],
    }
    byId.set(row.id, item)
    const chapterPriorities =
      priorities.get(row.id) ?? new Map<string, number>()
    chapterPriorities.set(row.provider, row.priority)
    priorities.set(row.id, chapterPriorities)
    item.providers.push(row.provider)
  }
  for (const [id, item] of byId) {
    const order = priorities.get(id)
    item.providers.sort(
      (a, b) =>
        (order?.get(a) ?? 0) - (order?.get(b) ?? 0) || a.localeCompare(b)
    )
    item.pageCount =
      rows.find(
        (row) =>
          row.id === id &&
          row.provider === item.providers[0] &&
          row.pageCount !== null
      )?.pageCount ?? null
  }
  return [...byId.values()]
}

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
