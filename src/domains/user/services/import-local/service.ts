/**
 * Uploads a device's guest progress into the visitor's (or account's) data.
 *
 * @module domains/user/services/import-local/service
 * @remarks
 * Progress only: the list is never touched (no "move in list", no advance), so
 * an upload cannot change what the user curated. The original `updatedAt` is
 * kept, clamped to now, and a stored newer position always wins.
 */
import { importLocalRepository } from '@user/repositories/import-local'
import type {
  EpisodeProgressRow,
  MangaProgressRow,
} from '@user/repositories/import-local'
import type {
  ImportedEpisode,
  ImportedManga,
  ImportLocalBody,
} from '@user/schemas/import-local-schema'
import { computeCompleted } from '@user/services/watch-progress/completion'

/** Keeps the newest entry per key. */
const newestPerKey = <T extends { updatedAt: Date }>(
  items: T[],
  keyOf: (item: T) => string
): T[] => {
  const newest = new Map<string, T>()
  for (const item of items) {
    const kept = newest.get(keyOf(item))
    if (!kept || item.updatedAt > kept.updatedAt) newest.set(keyOf(item), item)
  }
  return [...newest.values()]
}

/** A device clock ahead of the server must not beat real progress later. */
const clamp = (date: Date, now: Date): Date => (date > now ? now : date)

const importEpisodes = async (
  userId: string,
  entries: ImportedEpisode[],
  now: Date
): Promise<number> => {
  if (entries.length === 0) return 0
  const unique = newestPerKey(
    entries,
    (entry) => `${entry.animeId}:${entry.episodeNumber}`
  )
  const catalog = await importLocalRepository.findEpisodes(unique)
  const ids = new Map(
    catalog.map((row) => [`${row.animeId}:${row.number}`, row.id])
  )
  const rows: EpisodeProgressRow[] = unique.flatMap((entry) => {
    const episodeId = ids.get(`${entry.animeId}:${entry.episodeNumber}`)
    if (episodeId === undefined) return []
    const progress = {
      progressSeconds: entry.seconds,
      durationSeconds: entry.duration ?? null,
    }
    return [
      {
        animeId: entry.animeId,
        episodeId,
        episodeNumber: entry.episodeNumber,
        ...progress,
        completed: computeCompleted(progress, undefined),
        updatedAt: clamp(entry.updatedAt, now),
      },
    ]
  })
  return rows.length === 0
    ? 0
    : importLocalRepository.upsertEpisodes(userId, rows)
}

const importManga = async (
  userId: string,
  entries: ImportedManga[],
  now: Date
): Promise<number> => {
  if (entries.length === 0) return 0
  const unique = newestPerKey(entries, (entry) => String(entry.mangaId))
  const known = new Set(
    await importLocalRepository.findMangaIds(unique.map((e) => e.mangaId))
  )
  const rows: MangaProgressRow[] = unique.flatMap((entry) => {
    if (!known.has(entry.mangaId) || !entry.source || !entry.chapterId) {
      return []
    }
    return [
      {
        mangaId: entry.mangaId,
        source: entry.source,
        chapterId: entry.chapterId,
        chapterNumber: entry.chapterNumber,
        page: entry.page,
        pageCount: entry.pageCount ?? 0,
        updatedAt: clamp(entry.updatedAt, now),
      },
    ]
  })
  return rows.length === 0 ? 0 : importLocalRepository.upsertManga(userId, rows)
}

export const importLocalService = {
  /**
   * @returns How many episode and manga positions were stored (unknown catalog
   * ids and positions older than the stored ones are not counted).
   */
  async importLocal(
    userId: string,
    body: ImportLocalBody
  ): Promise<{ episodes: number; manga: number }> {
    const now = new Date()
    const [episodes, mangaCount] = await Promise.all([
      importEpisodes(userId, body.episodes, now),
      importManga(userId, body.manga, now),
    ])
    return { episodes, manga: mangaCount }
  },
}
