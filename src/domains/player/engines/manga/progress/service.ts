/**
 * Local reading progress: the last page index per chapter.
 *
 * @module domains/player/engines/manga/progress/service
 * @remarks
 * Stored in `localStorage` for now; a `manga_read_progress` table can replace
 * it later without touching the engine. Storage may be blocked or full, so
 * every access is guarded and a failure just means "no saved page".
 */
import type { ChapterRef } from '@player/manga-sources'
import { PROGRESS_STORAGE_PREFIX } from '../constants'

const keyOf = (sourceId: string, ref: ChapterRef): string =>
  `${PROGRESS_STORAGE_PREFIX}:${sourceId}:${ref.mangaId}:${ref.chapterId}`

/** Reads and writes the page index of each chapter. */
export class MangaProgressStore {
  constructor(private readonly storage?: Storage) {}

  /** Saved page index, or `null` when none or unreadable. */
  read(sourceId: string, ref: ChapterRef): number | null {
    try {
      const raw = this.storage?.getItem(keyOf(sourceId, ref))
      const page = raw === null || raw === undefined ? Number.NaN : Number(raw)
      // Older builds stored fractions; read them as the page they started on.
      return Number.isFinite(page) && page >= 0 ? Math.floor(page) : null
    } catch {
      return null
    }
  }

  /** Saves the page index; failures are ignored. */
  save(sourceId: string, ref: ChapterRef, page: number): void {
    try {
      this.storage?.setItem(keyOf(sourceId, ref), String(Math.floor(page)))
    } catch {
      // Blocked or full storage only loses resume, never breaks reading.
    }
  }
}
