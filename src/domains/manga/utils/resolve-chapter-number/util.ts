/**
 * Finds a readable source for a chapter known only by its number.
 *
 * @module domains/manga/utils/resolve-chapter-number/util
 * @remarks
 * Catalog chapters are listed before any provider was asked, so opening one is
 * what resolves it: the stored chapters are checked first, then a refresh runs
 * (at most one per manga in a short window, shared by its readers) and the wait
 * ends as soon as some provider stores the number.
 */
import {
  claimMangaOpenCooldown,
  isMangaPending,
} from '@manga/cache/manga-source-state'
import { mangaChapterRepository } from '@manga/repositories/manga-chapter'
import {
  mangaRefresher,
  type MangaRefreshTarget,
} from '@manga/services/manga-refresh'
import { sameBaseLanguage } from '@player/utils/manga-language'
import {
  CHAPTER_RESOLVE_INTERVAL_MS,
  CHAPTER_RESOLVE_TIMEOUT_MS,
} from './constants'

const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))

const findStored = async (
  malId: number,
  number: number,
  language?: string
): Promise<number | undefined> => {
  const rows = await mangaChapterRepository.findByNumber(malId, number)
  const sameLanguage = (row: { language: string }) =>
    language !== undefined && sameBaseLanguage(row.language, language)
  const found =
    rows.find((row) => row.language === language) ?? rows.find(sameLanguage)
  return (found ?? rows[0])?.id
}

/**
 * @param options - Work (with the titles providers search), number and the
 * preferred language; another language is used when that one lacks the chapter
 * @returns `manga_chapter.id`, or `undefined` when no source has it right now
 * @throws {InfraError} On database failure
 */
export const resolveChapterNumber = async ({
  target,
  number,
  language,
  timeoutMs = CHAPTER_RESOLVE_TIMEOUT_MS,
  intervalMs = CHAPTER_RESOLVE_INTERVAL_MS,
}: {
  target: MangaRefreshTarget
  number: number
  language?: string
  timeoutMs?: number
  intervalMs?: number
}): Promise<number | undefined> => {
  const { malId } = target
  const stored = await findStored(malId, number, language)
  if (stored !== undefined) return stored

  // Without the slot another search just ran or runs: only its result is read.
  let isRefreshing = await claimMangaOpenCooldown(malId)
  if (isRefreshing) {
    void mangaRefresher
      .refresh(target)
      .catch(() => false)
      .finally(() => {
        isRefreshing = false
      })
  }
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    await pause(intervalMs)
    // Read before the rows: the last provider stores, then clears the flag.
    const isSearching = isRefreshing || (await isMangaPending(malId))
    const found = await findStored(malId, number, language)
    if (found !== undefined || !isSearching) return found
  }
  return undefined
}
