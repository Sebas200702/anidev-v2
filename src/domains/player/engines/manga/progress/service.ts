/**
 * Local reading progress: the last page index per chapter.
 *
 * @module domains/player/engines/manga/progress/service
 * @remarks
 * Stored in `localStorage`. The value under
 * `anidev:manga:progress:<scope>:<source>:<manga>:<chapter>` (`<scope>` is
 * `user:<id>` or `guest`, resolved on every call) stays the bare page
 * index (what the resume helpers read); the details the "continue" section
 * needs (`updatedAt`, page count, chapter number) live as JSON under the
 * sibling `anidev:manga:progress-meta:*` key. Storage may be blocked or full,
 * so every access is guarded and a failure just means "no saved page".
 */
import type { ChapterRef } from '@player/manga-sources'
import {
  currentUserId,
  migrateLegacyProgress,
  scopedKeyPrefix,
} from '@player/utils/storage-scope'
import {
  PROGRESS_META_PREFIX,
  PROGRESS_STORAGE_PREFIX,
} from '@player/engines/manga/constants'
import { toStoredMediaUrl } from '@utils/media-revision'
import type { MangaProgressSync } from './sync'
import type { MangaProgressMeta, MangaProgressRecord } from './types'

const suffixOf = (sourceId: string, ref: ChapterRef): string =>
  `${sourceId}:${ref.mangaId}:${ref.chapterId}`

/** Reads and writes the page index of each chapter. */
export class MangaProgressStore {
  constructor(
    private readonly storage?: Storage,
    private readonly sync?: MangaProgressSync,
    private readonly now: () => number = Date.now,
    private readonly userId: () => string | null = currentUserId
  ) {}

  private prefix(base: string): string {
    return scopedKeyPrefix(base, this.userId())
  }

  private migrate(): void {
    migrateLegacyProgress(this.storage)
  }

  /** Sends the position the account sync still holds back. */
  flush(): void {
    this.sync?.flush()
  }

  /** Saved page index, or `null` when none or unreadable. */
  read(sourceId: string, ref: ChapterRef): number | null {
    try {
      this.migrate()
      const raw = this.storage?.getItem(
        `${this.prefix(PROGRESS_STORAGE_PREFIX)}${suffixOf(sourceId, ref)}`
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
            ...(meta.coverUrl && { coverUrl: toStoredMediaUrl(meta.coverUrl) }),
            updatedAt: this.now(),
          }
        : null
    try {
      this.migrate()
      this.storage?.setItem(
        `${this.prefix(PROGRESS_STORAGE_PREFIX)}${suffix}`,
        String(index)
      )
      if (record) {
        this.storage?.setItem(
          `${this.prefix(PROGRESS_META_PREFIX)}${suffix}`,
          JSON.stringify(record)
        )
      }
    } catch {
      // Blocked or full storage only loses resume, never breaks reading.
    }
    if (record) this.sync?.record(record)
  }
}
