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
import {
  mangaChapterRepository,
  type MangaChapterSources,
} from '@manga/repositories/manga-chapter'
import { keepWorkChapters, lastChapterOf } from '@manga/utils/manga-work-length'
import { groupChapters } from './group'
import { toCatalogItems, withCatalog } from './catalog'
import { findMissing } from './missing'
import { resolveVolumes } from './volumes'
import { orderLanguages, pickLanguage } from './language'
import type {
  MangaCatalogItem,
  MangaChaptersState,
} from '@manga/types/manga-chapters-service-types'

/** Last chapter of a finished work; `undefined` when not certain. */
const loadLastChapter = async (malId: number, catalogLast?: string) =>
  lastChapterOf(
    await mangaCatalogRepository.getWorkLength(malId),
    Number(catalogLast ?? 0)
  )

export const mangaChaptersService = {
  resolveVolumes,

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
    if (summary.length === 0) return { chapters: [], languages: [], pending }

    const catalog = await mangaCatalogRepository.getChapters(malId)
    const last = await loadLastChapter(malId, catalog.at(-1)?.number)
    let known = summary
    for (;;) {
      const pick = pickLanguage(known, language)
      if (!pick) return { chapters: [], languages: [], pending }
      const { chosen, missing } = pick
      const stored = await mangaChapterRepository.getChapters(malId, chosen)
      const items = groupChapters(keepWorkChapters(stored, last))
      // Every chapter was of another work: this language has none.
      if (stored.length > 0 && items.length === 0) {
        known = known.filter((entry) => entry.language !== chosen)
        continue
      }
      const counted = known.map((entry) =>
        entry.language === chosen && items.length > 0
          ? { ...entry, count: items.length }
          : entry
      )
      return {
        chapters: withCatalog(malId, items, catalog),
        languages: orderLanguages(counted, chosen),
        pending,
        missing: findMissing(malId, items, catalog, last),
        activeLanguage: chosen,
        ...(missing ? { requestedLanguage: missing } : {}),
      }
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
   * Finds the chapter after a stored one, in the same language. One with no
   * source there is returned by number (`n12`), never skipped.
   *
   * @param malId - MyAnimeList id of the work
   * @param chapterId - `manga_chapter.id` of the chapter just read
   * @returns `null` when it was the last chapter or is unknown
   * @throws {InfraError} On database failure
   */
  async next(
    malId: number,
    chapterId: number
  ): Promise<{
    id: number | string
    number: number
    volume: number | null
  } | null> {
    const current = await mangaChapterRepository.getChapterSources(
      malId,
      chapterId
    )
    if (!current) return null
    const after = Number(current.number)
    const { chapters, missing } = await this.list(malId, current.language)
    const [next] = [...chapters, ...(missing ?? [])]
      .filter(({ number }) => number > after)
      .sort((a, b) => a.number - b.number)
    return next
      ? { id: next.id, number: next.number, volume: next.volume ?? null }
      : null
  },
}
