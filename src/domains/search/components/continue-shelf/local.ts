/**
 * What this device remembers of anime and manga in progress.
 *
 * @module domains/search/components/continue-shelf/local
 * @remarks
 * Reads the stores the players write for the account on this device (or the
 * guest): the anime map under `anidev:player:progress:<scope>` and the
 * reader's `anidev:manga:progress-meta:<scope>:*` details. One entry per title, the newest; storage that is blocked or
 * corrupt just means nothing to continue.
 */
import { LOCAL_PROGRESS_KEY } from '@player/constants'
import {
  currentUserId,
  migrateLegacyProgress,
  scopedKeyPrefix,
  scopedStorageKey,
} from '@player/utils/storage-scope'
import {
  PROGRESS_META_PREFIX,
  PROGRESS_STORAGE_PREFIX,
} from '@player/engines/manga/constants'
import { toStoredMediaUrl } from '@utils/media-revision'
import type {
  ContinueMangaItem,
  LocalAnimeEntry,
  LocalMangaEntry,
} from './types'

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

const newestPerTitle = <T extends { updatedAt: number }>(
  entries: readonly T[],
  titleOf: (entry: T) => number
): T[] => {
  const newest = new Map<number, T>()
  for (const entry of entries) {
    const current = newest.get(titleOf(entry))
    if (!current || entry.updatedAt > current.updatedAt) {
      newest.set(titleOf(entry), entry)
    }
  }
  return [...newest.values()].sort((a, b) => b.updatedAt - a.updatedAt)
}

/** Anime positions of this device, newest per anime first. */
export const readLocalAnime = (limit: number): LocalAnimeEntry[] => {
  try {
    migrateLegacyProgress()
    const map: unknown = JSON.parse(
      localStorage.getItem(
        scopedStorageKey(LOCAL_PROGRESS_KEY, currentUserId())
      ) ?? '{}'
    )
    if (typeof map !== 'object' || map === null) return []
    const entries: LocalAnimeEntry[] = []
    for (const [key, value] of Object.entries(map)) {
      const [malId, number] = key.split(':').map(Number)
      const { seconds, duration, updatedAt } = (value ?? {}) as Record<
        string,
        unknown
      >
      if (!malId || !number) continue
      if (!isNumber(seconds) || !isNumber(duration) || !isNumber(updatedAt)) {
        continue
      }
      entries.push({ malId, number, seconds, duration, updatedAt })
    }
    return newestPerTitle(entries, ({ malId }) => malId).slice(0, limit)
  } catch {
    return []
  }
}

const toMangaEntry = (raw: string | null): LocalMangaEntry | null => {
  try {
    const value = JSON.parse(raw ?? 'null') as Record<string, unknown> | null
    if (!value) return null
    const { mangaId, source, chapterId, chapterNumber, page, pageCount } = value
    const { updatedAt } = value
    if (!isNumber(mangaId) || !isNumber(page) || !isNumber(pageCount)) {
      return null
    }
    if (!isNumber(updatedAt)) return null
    if (typeof source !== 'string' || typeof chapterId !== 'string') return null
    return {
      mangaId,
      source,
      chapterId,
      chapterNumber: isNumber(chapterNumber) ? chapterNumber : null,
      page,
      pageCount,
      ...(typeof value.coverUrl === 'string' && { coverUrl: value.coverUrl }),
      updatedAt,
    }
  } catch {
    return null
  }
}

/** Reading positions of this device, newest per manga first. */
export const readLocalManga = (limit: number): LocalMangaEntry[] => {
  try {
    migrateLegacyProgress()
    const prefix = scopedKeyPrefix(PROGRESS_META_PREFIX)
    const entries = Object.keys(localStorage)
      .filter((key) => key.startsWith(prefix))
      .map((key) => toMangaEntry(localStorage.getItem(key)))
      .filter((entry): entry is LocalMangaEntry => entry !== null)
    return newestPerTitle(entries, ({ mangaId }) => mangaId).slice(0, limit)
  } catch {
    return []
  }
}

/**
 * Lets the reader resume an account entry on this device: the reader only
 * reads local progress, so the account's page is written there when it is
 * newer than what this device kept for that chapter.
 */
export const seedLocalManga = (item: ContinueMangaItem): void => {
  try {
    migrateLegacyProgress()
    const suffix = `${item.source}:${item.mangaId}:${item.chapterId}`
    const metaKey = `${scopedKeyPrefix(PROGRESS_META_PREFIX)}${suffix}`
    const local = toMangaEntry(localStorage.getItem(metaKey))
    const updatedAt = Date.parse(item.updatedAt)
    if (Number.isNaN(updatedAt) || (local && local.updatedAt >= updatedAt)) {
      return
    }
    localStorage.setItem(
      `${scopedKeyPrefix(PROGRESS_STORAGE_PREFIX)}${suffix}`,
      String(item.page)
    )
    const record: LocalMangaEntry = {
      mangaId: item.mangaId,
      source: item.source,
      chapterId: item.chapterId,
      chapterNumber: item.chapterNumber,
      page: item.page,
      pageCount: item.pageCount,
      ...(item.coverUrl && { coverUrl: toStoredMediaUrl(item.coverUrl) }),
      updatedAt,
    }
    localStorage.setItem(metaKey, JSON.stringify(record))
  } catch {
    // Without storage the reader just opens at the first page.
  }
}
