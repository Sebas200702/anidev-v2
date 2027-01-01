/**
 * Chapter opening and progress saving for the manga engine.
 *
 * @module domains/player/engines/manga/open-chapter
 */
import type { ChapterRef, MangaPage } from '@player/manga-sources'
import type {
  EngineLoadOptions,
  EngineSnapshot,
  EngineStatus,
  MangaItem,
} from '@player/types'
import { clampPage, stepPosition } from './navigation'
import { findReadableElsewhere } from './pageless-fallback'
import { parseChapterId } from '@manga/utils/manga-chapter-id'
import { sameBaseLanguage } from '@player/utils/manga-language'
import { bufferedPages } from './preload'
import { type ReadingSettings, buildSpreads } from './reading'
import { parseChapterNumber } from './progress/chapter-number'
import type { MangaProgressMeta } from './progress/types'
import type { MangaEngineDeps } from './types'

/** What a successful chapter open resolved. */
export interface OpenedChapter {
  ref: ChapterRef
  pages: MangaPage[]
  chapterNumber: number | null
  position: number
  /** Language the named chapter had no pages in; `null` when it opened as named. */
  fellBackFrom: string | null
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
  let pages = await deps.source.getPages(opened, options.signal)
  if (options.signal.aborted) return null
  let ref = deps.source.getStoredRef?.(opened) ?? opened
  let fellBackFrom: string | null = null
  const isNumbered = parseChapterId(chapterId)?.kind === 'numbered'
  if (isNumbered && language && !sameBaseLanguage(ref.language, language)) {
    // The server found the chapter only in another language.
    fellBackFrom = language
  }
  if (pages.length === 0 && !isNumbered) {
    // Listed but empty: the same number elsewhere, as on any other path.
    const preferred = deps.preferredLanguage?.(mangaId)
    const other = await findReadableElsewhere(
      deps.source,
      opened,
      preferred,
      options.signal
    )
    if (options.signal.aborted) return null
    if (other) {
      ;({ pages, ref } = other)
      fellBackFrom = language
    }
  }
  const saved = deps.progress?.read(deps.source.id, ref)
  // The coordinator always passes a start (0 when the item has no stored
  // position), so only a real page beats the chapter's saved progress.
  const startAt = options.startAt || saved || 0
  return {
    ref,
    pages,
    chapterNumber: parseChapterNumber(item.subtitle),
    position: clampPage(startAt, pages.length),
    fellBackFrom,
  }
}

/** Persists the reader's page for `ref`. */
export const saveChapterProgress = (
  deps: MangaEngineDeps,
  ref: ChapterRef | null,
  page: number,
  meta: MangaProgressMeta
): void => {
  if (!ref) return
  deps.progress?.save(deps.source.id, ref, page, meta)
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
  const spreads =
    reading.effectiveMode === 'double' ? buildSpreads(pages) : null
  return stepPosition(position, delta, pages.length, spreads)
}
