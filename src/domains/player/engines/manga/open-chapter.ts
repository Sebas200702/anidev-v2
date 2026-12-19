/**
 * Chapter opening and progress saving for the manga engine.
 *
 * @module domains/player/engines/manga/open-chapter
 */
import type { ChapterRef, MangaPage } from '@player/manga-sources'
import type { EngineLoadOptions, MangaItem } from '@player/types'
import type { EngineSnapshot, EngineStatus } from '@player/types'
import { clampPage, stepPosition } from './navigation'
import { bufferedPages } from './preload'
import { type ReadingSettings, buildSpreads } from './reading'
import { parseChapterNumber } from './progress/chapter-number'
import type { MangaEngineDeps } from './types'

/** What a successful chapter open resolved. */
export interface OpenedChapter {
  ref: ChapterRef
  pages: MangaPage[]
  chapterNumber: number | null
  position: number
}

/**
 * Loads the pages of `item` and picks the start page: a real `startAt` beats
 * the chapter's saved progress. Returns `null` when the load was aborted.
 */
export const openChapter = async (
  deps: MangaEngineDeps,
  item: MangaItem,
  options: EngineLoadOptions
): Promise<OpenedChapter | null> => {
  const { mangaId, chapterId, language } = item.payload
  const opened = { mangaId, chapterId, language }
  const pages = await deps.source.getPages(opened)
  if (options.signal.aborted) return null
  // Progress, context and language switches follow the stored chapter.
  const ref = deps.source.getStoredRef?.(opened) ?? opened
  const saved = deps.progress?.read(deps.source.id, ref)
  // The coordinator always passes a start (0 when the item has no stored
  // position), so only a real page beats the chapter's saved progress.
  const startAt = options.startAt || saved || 0
  return {
    ref,
    pages,
    chapterNumber: parseChapterNumber(item.subtitle),
    position: clampPage(startAt, pages.length),
  }
}

/** Persists the reader's page for `ref`. */
export const saveChapterProgress = (
  deps: MangaEngineDeps,
  ref: ChapterRef | null,
  page: number,
  pageCount: number,
  chapterNumber: number | null
): void => {
  if (!ref) return
  deps.progress?.save(deps.source.id, ref, page, { pageCount, chapterNumber })
}

/** Engine snapshot of the current page, page count and status. */
export const snapshotOf = (
  position: number,
  pageCount: number,
  status: EngineStatus
): EngineSnapshot => ({
  position,
  duration: pageCount,
  buffered: bufferedPages(position, pageCount),
  status,
})

/** Next position `delta` pages (a spread in double mode) away, or `null`. */
export const stepWithReading = (
  reading: ReadingSettings,
  pages: MangaPage[],
  position: number,
  delta: 1 | -1
): number | null => {
  const spreads = reading.state.mode === 'double' ? buildSpreads(pages) : null
  return stepPosition(position, delta, pages.length, spreads)
}
