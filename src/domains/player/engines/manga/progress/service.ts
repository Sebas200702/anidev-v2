/**
 * Local reading progress: the last page index per chapter.
 *
 * @module domains/player/engines/manga/progress/service
 * @remarks
 * Stored in `localStorage`. The value under
 * `anidev:manga:progress:<source>:<manga>:<chapter>` stays the bare page
 * index (what the resume helpers read); the details the "continue" section
 * needs (`updatedAt`, page count, chapter number) live as JSON under the
 * sibling `anidev:manga:progress-meta:*` key. Storage may be blocked or full,
 * so every access is guarded and a failure just means "no saved page".
 */
import type { ChapterRef } from '@player/manga-sources'
import { PROGRESS_META_PREFIX, PROGRESS_STORAGE_PREFIX } from '../constants'
import type { MangaProgressSync } from './sync'
import type { MangaProgressMeta, MangaProgressRecord } from './types'

const suffixOf = (sourceId: string, ref: ChapterRef): string =>
  `${sourceId}:${ref.mangaId}:${ref.chapterId}`

/** Reads and writes the page index of each chapter. */
export class MangaProgressStore {
  constructor(
    private readonly storage?: Storage,
    private readonly sync?: MangaProgressSync,
    private readonly now: () => number = Date.now
  ) {}

  /** Saved page index, or `null` when none or unreadable. */
  read(sourceId: string, ref: ChapterRef): number | null {
    try {
      const raw = this.storage?.getItem(
        `${PROGRESS_STORAGE_PREFIX}:${suffixOf(sourceId, ref)}`
      )
      const page = raw === null || raw === undefined ? Number.NaN : Number(raw)
      // Older builds stored fractions; read them as the page they started on.
      return Number.isFinite(page) && page >= 0 ? Math.floor(page) : null
    } catch {
      return null
    }
  }

  /**
   * Saves the page index and, with `meta`, its details; the account gets it
   * too when the sender allows. Failures are ignored.
   */
  save(
    sourceId: string,
    ref: ChapterRef,
    page: number,
    meta?: MangaProgressMeta
  ): void {
    const index = Math.floor(page)
    const suffix = suffixOf(sourceId, ref)
    const mangaId = Number(ref.mangaId)
    const record: MangaProgressRecord | null =
      meta && Number.isFinite(mangaId)
        ? {
            mangaId,
            source: sourceId,
            chapterId: ref.chapterId,
            chapterNumber: meta.chapterNumber,
            page: index,
            pageCount: meta.pageCount,
            updatedAt: this.now(),
          }
        : null
    try {
      this.storage?.setItem(
        `${PROGRESS_STORAGE_PREFIX}:${suffix}`,
        String(index)
      )
      if (record) {
        this.storage?.setItem(
          `${PROGRESS_META_PREFIX}:${suffix}`,
          JSON.stringify(record)
        )
      }
    } catch {
      // Blocked or full storage only loses resume, never breaks reading.
    }
    if (record) this.sync?.record(record)
  }
}
