/**
 * Service for watch progress reconciliation.
 *
 * @module domains/user/services/watch-progress/service
 */
import { watchProgressRepository } from '@user/repositories/watch-progress'
import {
  mapWatchProgress,
  mapWatchProgressEntry,
} from '@user/mappers/watch-progress'
import { referencedEpisodeNotFound } from '@user/errors'
import type { WatchProgressEntry } from '@user/schemas/watch-progress-schema'

const completionThreshold = 0.9

const computeCompleted = (entry: WatchProgressEntry): boolean => {
  if (!entry.durationSeconds || entry.durationSeconds <= 0) return false
  return entry.progressSeconds / entry.durationSeconds >= completionThreshold
}

export const watchProgressService = {
  async list(userId: string, animeId?: number) {
    const rows = await watchProgressRepository.getWatchProgress(userId)
    if (animeId) {
      return mapWatchProgress(rows.filter((r) => r.animeId === animeId))
    }
    const incomplete = rows.filter((r) => !r.completed)
    const byAnime = new Map<number, (typeof rows)[number]>()
    for (const r of incomplete.sort(
      (a, b) => b.watchedAt.getTime() - a.watchedAt.getTime()
    )) {
      if (!byAnime.has(r.animeId)) byAnime.set(r.animeId, r)
    }
    return mapWatchProgress([...byAnime.values()])
  },

  /**
   * Persists progress for an episode that belongs to `entry.animeId`.
   *
   * @throws ReferencedEpisodeNotFoundError (404) when the episode does not exist
   * or belongs to another anime.
   * @remarks The newest-or-better decision is made atomically by the
   * repository, not by a read-then-write here (TOCTOU).
   */
  async upsert(userId: string, entry: WatchProgressEntry) {
    const episodeNumber = await watchProgressRepository.findEpisodeNumber(
      entry.animeId,
      entry.episodeId
    )
    if (episodeNumber === undefined)
      throw referencedEpisodeNotFound(entry.animeId, entry.episodeId)

    const row = await watchProgressRepository.upsertWatchProgress(
      userId,
      { ...entry, episodeNumber: entry.episodeNumber ?? episodeNumber },
      computeCompleted(entry)
    )
    return mapWatchProgressEntry(row)
  },
  /** Forgets where the user left every episode. */
  clear: (userId: string): Promise<number> =>
    watchProgressRepository.clearWatchProgress(userId),
}
