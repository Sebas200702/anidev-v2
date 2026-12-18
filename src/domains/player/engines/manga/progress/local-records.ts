/**
 * Reads the reading positions this device keeps for one account namespace.
 *
 * @module domains/player/engines/manga/progress/local-records
 * @remarks
 * The details of each chapter live as JSON under the `PROGRESS_META_PREFIX`
 * keys of the namespace (see `MangaProgressStore`). Unreadable entries are
 * skipped; storage may be blocked.
 */
import { scopedKeyPrefix } from '@player/utils/storage-scope'
import { PROGRESS_META_PREFIX } from '../constants'
import type { MangaProgressRecord } from './types'

const isRecord = (value: unknown): value is MangaProgressRecord => {
  if (typeof value !== 'object' || value === null) return false
  const r = value as Record<string, unknown>
  return (
    typeof r.mangaId === 'number' &&
    typeof r.source === 'string' &&
    typeof r.chapterId === 'string' &&
    typeof r.page === 'number' &&
    typeof r.updatedAt === 'number'
  )
}

/** Saved positions of the namespace (`null` is the guest one), newest first. */
export const readLocalMangaRecords = (
  userId: string | null = null,
  storage: Storage | undefined = globalThis.localStorage
): MangaProgressRecord[] => {
  if (!storage) return []
  try {
    const prefix = scopedKeyPrefix(PROGRESS_META_PREFIX, userId)
    return Object.keys(storage)
      .filter((key) => key.startsWith(prefix))
      .flatMap((key) => {
        const parsed: unknown = JSON.parse(storage.getItem(key) ?? 'null')
        return isRecord(parsed) ? [parsed] : []
      })
      .sort((a, b) => b.updatedAt - a.updatedAt)
  } catch {
    return []
  }
}
