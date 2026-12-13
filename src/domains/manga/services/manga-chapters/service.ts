/**
 * Chapter list of a manga, grouped by chapter across providers.
 *
 * @module domains/manga/services/manga-chapters/service
 * @remarks
 * Read-only: it never triggers a scraper refresh (the page loader does), so
 * it is safe for the hydration polling endpoint. The pending flag fails open.
 */
import { isMangaPending } from '../../cache/manga-source-state'
import { mangaChapterRepository } from '../../repositories/manga-chapter'
import type { MangaChapterSourceRow } from '../../repositories/manga-chapter'
import type { MangaChapterItem, MangaChaptersState } from './types'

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
   * Lists the chapters of one language.
   *
   * @param malId - MyAnimeList id of the work
   * @param language - Wanted language; falls back to the language with the
   * most chapters when omitted or not stored
   * @throws {InfraError} On database failure
   */
  async list(malId: number, language?: string): Promise<MangaChaptersState> {
    const [languages, pending] = await Promise.all([
      mangaChapterRepository.getLanguageSummary(malId),
      isMangaPending(malId, language),
    ])
    if (languages.length === 0) return { chapters: [], languages, pending }

    const chosen = languages.some((entry) => entry.language === language)
      ? (language as string)
      : languages.reduce(
          (best, entry) => (entry.count > best.count ? entry : best),
          languages[0]
        ).language
    const rows = await mangaChapterRepository.getChapters(malId, chosen)
    return { chapters: groupChapters(rows), languages, pending }
  },
}
