/**
 * Folds provider chapter rows into one item per chapter.
 *
 * @module domains/manga/services/manga-chapters/group
 */
import type { MangaChapterSourceRow } from '@manga/repositories/manga-chapter'
import type { MangaChapterItem } from '@manga/types/manga-chapters-service-types'

/** Folds provider rows into one item per chapter, providers by priority. */
export const groupChapters = (
  rows: MangaChapterSourceRow[]
): MangaChapterItem[] => {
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
