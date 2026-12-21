/**
 * Browser-side read of the saved manga reading progress.
 *
 * @module domains/manga/utils/saved-progress
 */
import {
  migrateLegacyProgress,
  scopedKeyPrefix,
} from '@player/utils/storage-scope'
import { PROGRESS_STORAGE_PREFIX } from '@player/engines/manga/constants'
import { collectProgress } from '@manga/utils/manga-reading-plan'

/** Saved chapter progress of one manga from localStorage; empty when storage is unavailable. */
export const readSavedProgress = (malId: number): Map<number, number> => {
  try {
    migrateLegacyProgress()
    const entries: [string, string | null][] = []
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i)
      if (key) entries.push([key, localStorage.getItem(key)])
    }
    return collectProgress(
      entries,
      malId,
      scopedKeyPrefix(PROGRESS_STORAGE_PREFIX)
    )
  } catch {
    return new Map()
  }
}
